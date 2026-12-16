SET search_path TO public;

-- ============================================================
-- TORQUED — Migration 080: workshop bank accounts and weekly payouts
--
-- workshop_payout_accounts  one row per workshop: its Torqued account number
--                           (TQ10001…, the Reference on every payout) and its
--                           bank account. New or changed bank details can't be
--                           paid until an admin marks them checked.
-- payout_receipts           what Stripe collected for each booking, net figures
-- payout_runs/items/lines   each weekly payout, per workshop, per payment. What a
--                           workshop is owed = receipts less every line already
--                           in a run, so nothing is missed or paid twice.
-- payout_settings           Torqued's own paying account and the accounts email
-- payout_audit              who changed or did what
--
-- Every table has row level security on with NO policies, and the anon and
-- signed-in roles have no privileges at all: only the server can touch them.
-- Amounts are whole cents. Safe to run twice. Run after the code is deployed.
-- ============================================================

BEGIN;

CREATE SEQUENCE IF NOT EXISTS public.workshop_account_no_seq START 10001;

CREATE TABLE IF NOT EXISTS public.workshop_payout_accounts (
  mechanic_id         uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_no          text NOT NULL UNIQUE DEFAULT 'TQ' || nextval('public.workshop_account_no_seq'),
  bank_account_name   text,
  bank_account_number text CHECK (bank_account_number ~ '^\d{2}-\d{4}-\d{7}-\d{2,3}$'),
  bank_updated_at     timestamptz,
  bank_verified_at    timestamptz,
  bank_verified_by    text,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payout_receipts (
  stripe_session_id text PRIMARY KEY,
  payment_intent_id text,
  booking_id        text NOT NULL,
  gross_cents       integer NOT NULL,
  refunded_cents    integer NOT NULL DEFAULT 0,
  fee_cents         integer,               -- null until Stripe has settled the charge
  dispute_status    text,
  paid_at           timestamptz NOT NULL,
  synced_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payout_receipts_intent_idx ON public.payout_receipts (payment_intent_id);

CREATE TABLE IF NOT EXISTS public.payout_runs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_ending  date NOT NULL,
  status       text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'paid', 'cancelled')),
  created_by   text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  closed_by    text,
  closed_at    timestamptz
);
-- One open payout at a time, so two people can't both pay the same jobs.
CREATE UNIQUE INDEX IF NOT EXISTS payout_runs_one_draft ON public.payout_runs ((true)) WHERE status = 'draft';

-- Names and bank details are copied in, so a paid run always shows what was paid where.
CREATE TABLE IF NOT EXISTS public.payout_items (
  run_id              uuid NOT NULL REFERENCES public.payout_runs(id) ON DELETE RESTRICT,
  mechanic_id         uuid NOT NULL,
  workshop_name       text NOT NULL,
  account_no          text NOT NULL,
  bank_account_name   text NOT NULL,
  bank_account_number text NOT NULL,
  jobs                integer NOT NULL,
  gross_cents         integer NOT NULL,
  refunded_cents      integer NOT NULL,
  fee_cents           integer NOT NULL,
  adjustment_cents    integer NOT NULL DEFAULT 0,
  net_cents           integer NOT NULL CHECK (net_cents > 0),
  PRIMARY KEY (run_id, mechanic_id)
);
CREATE INDEX IF NOT EXISTS payout_items_mechanic_idx ON public.payout_items (mechanic_id);

CREATE TABLE IF NOT EXISTS public.payout_lines (
  run_id            uuid NOT NULL,
  mechanic_id       uuid NOT NULL,
  stripe_session_id text NOT NULL REFERENCES public.payout_receipts(stripe_session_id) ON DELETE RESTRICT,
  booking_id        text NOT NULL,
  amount_cents      integer NOT NULL,
  PRIMARY KEY (run_id, stripe_session_id),
  FOREIGN KEY (run_id, mechanic_id) REFERENCES public.payout_items(run_id, mechanic_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS payout_lines_session_idx ON public.payout_lines (stripe_session_id);

CREATE TABLE IF NOT EXISTS public.payout_settings (
  id               boolean PRIMARY KEY DEFAULT true CHECK (id),
  payer_name       text,
  payer_account    text CHECK (payer_account ~ '^\d{2}-\d{4}-\d{7}-\d{2,3}$'),
  accounts_email   text,
  synced_to        timestamptz,
  last_report_week date
);
INSERT INTO public.payout_settings (id) VALUES (true) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.payout_audit (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at          timestamptz NOT NULL DEFAULT now(),
  actor       text NOT NULL,
  action      text NOT NULL,
  mechanic_id uuid,
  run_id      uuid,
  detail      jsonb
);

-- Saves a payout run in one go, and refuses if anything in it was paid since the report was worked out.
CREATE OR REPLACE FUNCTION public.create_payout_run(p_week_ending date, p_actor text, p_items jsonb, p_lines jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_run uuid;
BEGIN
  INSERT INTO public.payout_runs (week_ending, created_by) VALUES (p_week_ending, p_actor) RETURNING id INTO v_run;

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_lines) l
    WHERE (l->>'already_paid_cents')::int <> COALESCE((
      SELECT sum(pl.amount_cents) FROM public.payout_lines pl JOIN public.payout_runs r ON r.id = pl.run_id
      WHERE pl.stripe_session_id = l->>'stripe_session_id' AND r.status <> 'cancelled'), 0)
  ) THEN RAISE EXCEPTION 'payout_changed'; END IF;

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) i
    WHERE (i->>'net_cents')::int <> (
      SELECT COALESCE(sum((l->>'amount_cents')::int), 0) FROM jsonb_array_elements(p_lines) l WHERE l->>'mechanic_id' = i->>'mechanic_id')
  ) THEN RAISE EXCEPTION 'payout_mismatch'; END IF;

  INSERT INTO public.payout_items (run_id, mechanic_id, workshop_name, account_no, bank_account_name, bank_account_number,
                                   jobs, gross_cents, refunded_cents, fee_cents, adjustment_cents, net_cents)
  SELECT v_run, (i->>'mechanic_id')::uuid, i->>'workshop_name', i->>'account_no', i->>'bank_account_name', i->>'bank_account_number',
         (i->>'jobs')::int, (i->>'gross_cents')::int, (i->>'refunded_cents')::int, (i->>'fee_cents')::int, (i->>'adjustment_cents')::int, (i->>'net_cents')::int
  FROM jsonb_array_elements(p_items) i;

  INSERT INTO public.payout_lines (run_id, mechanic_id, stripe_session_id, booking_id, amount_cents)
  SELECT v_run, (l->>'mechanic_id')::uuid, l->>'stripe_session_id', l->>'booking_id', (l->>'amount_cents')::int
  FROM jsonb_array_elements(p_lines) l;

  RETURN v_run;
END $$;

-- Lock everything to the server.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['workshop_payout_accounts','payout_receipts','payout_runs','payout_items','payout_lines','payout_settings','payout_audit'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON public.%I TO service_role', t);
  END LOOP;
END $$;
REVOKE ALL ON SEQUENCE public.workshop_account_no_seq FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SEQUENCE public.workshop_account_no_seq TO service_role;
REVOKE ALL ON FUNCTION public.create_payout_run(date, text, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_payout_run(date, text, jsonb, jsonb) TO service_role;

-- Every existing workshop gets an account number, oldest first.
INSERT INTO public.workshop_payout_accounts (mechanic_id)
SELECT id FROM public.profiles WHERE role = 'mechanic' ORDER BY created_at
ON CONFLICT (mechanic_id) DO NOTHING;

-- Move any bank details off profiles, a table other parts of the app read. Well-formed ones move
-- across (still needing a check before they're paid); the old columns are then cleared.
UPDATE public.workshop_payout_accounts a
SET bank_account_name = trim(p.bank_account_name), bank_account_number = trim(p.bank_account_number), bank_updated_at = now()
FROM public.profiles p
WHERE p.id = a.mechanic_id AND a.bank_account_number IS NULL
  AND trim(p.bank_account_number) ~ '^\d{2}-\d{4}-\d{7}-\d{2,3}$' AND trim(COALESCE(p.bank_account_name, '')) <> '';
UPDATE public.profiles SET bank_account_name = NULL, bank_account_number = NULL
WHERE bank_account_name IS NOT NULL OR bank_account_number IS NOT NULL;
-- ...and nothing can put a bank account back there.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_no_bank_details;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_no_bank_details CHECK (bank_account_name IS NULL AND bank_account_number IS NULL);

COMMIT;
