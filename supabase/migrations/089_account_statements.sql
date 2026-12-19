-- 089: Monthly account statements and account credit
--
-- Adds the per-account switch (on by default), a record of which month's statement has been
-- sent (so each goes once), and credit held on an account that isn't tied to a job.
-- Nothing is emailed automatically until this has run.
-- Safe to run before or after the code deploy, and safe to run twice.

begin;

alter table public.customer_accounts add column if not exists auto_statement boolean not null default true;

create table if not exists public.account_statements (
  mechanic_id   uuid not null,
  account_id    uuid not null references public.customer_accounts(id) on delete cascade,
  period        text not null check (period ~ '^[0-9]{4}-[0-9]{2}$'),
  sent_to       text,
  closing_cents bigint,
  sent_at       timestamptz not null default now(),
  primary key (account_id, period)
);
create table if not exists public.account_credits (
  id          uuid primary key default gen_random_uuid(),
  mechanic_id uuid not null,
  account_id  uuid not null references public.customer_accounts(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  method      text not null,
  note        text,
  at          timestamptz not null default now(),
  voided_at   timestamptz          -- entries made in error are voided, not deleted
);
create index if not exists account_credits_account on public.account_credits (account_id);

do $$
declare t text;
begin
  foreach t in array array['account_statements', 'account_credits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

commit;
