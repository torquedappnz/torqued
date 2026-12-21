-- 091: Mechanical breakdown insurance (MBI) resale
--
-- Three tables: one row of settings (the on/off switch, the underwriter, the rate card), the policies
-- customers take out, and the claims made on them. Only the server reads or writes them (row level
-- security is on with no policies, like the other server-only tables), so nothing here is readable
-- with the public key.
--
-- Nothing is visible to customers until an admin switches MBI on. Until then the pages are reachable
-- only with an admin sign-in. Safe to run before or after the code deploy, and safe to run twice.

begin;

create table if not exists public.mbi_settings (
  id          int primary key default 1 check (id = 1),
  enabled     boolean not null default false,       -- false: staff preview only
  underwriter jsonb   not null default '{}'::jsonb,  -- { name, email, phone, policyWording }
  rates       jsonb   not null default '{}'::jsonb,  -- the rate card; anything missing uses the built-in placeholder
  updated_at  timestamptz not null default now()
);
insert into public.mbi_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.mbi_policies (
  id              uuid primary key default gen_random_uuid(),
  number          bigint generated always as identity,
  owner_id        uuid not null references public.profiles(id),
  rego            text not null,
  make            text, model text, variant text, fuel text,
  year            int,
  odometer        int,
  tier            smallint not null check (tier in (1, 2)),
  european        boolean not null default false,
  turbo           boolean not null default false,
  hybrid          boolean not null default false,
  excess          int not null check (excess in (250, 500)),
  term_years      smallint not null check (term_years in (1, 2, 3)),
  pay_plan        text not null default 'lump' check (pay_plan in ('lump', 'afterpay', 'klarna', 'monthly')),
  premium         numeric(10,2) not null,            -- whole term, GST included, as quoted
  instalment      numeric(10,2),
  instalments     int,
  status          text not null default 'pending_underwriter'
                  check (status in ('pending_underwriter', 'awaiting_payment', 'active', 'expired', 'cancelled')),
  start_date      date,
  end_date        date,
  claimable_from  date,
  declarations    jsonb not null default '{}'::jsonb, -- private use, serviced to the maker's schedule, accepted terms
  rates_snapshot  jsonb,                              -- the rate card the price came from
  underwriter_ref text,
  payment_ref     text,
  notes           text,
  is_test         boolean not null default false,     -- made while previewing as staff
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists mbi_policies_owner_idx  on public.mbi_policies (owner_id);
create index if not exists mbi_policies_rego_idx   on public.mbi_policies (rego);
create index if not exists mbi_policies_status_idx on public.mbi_policies (status);

create table if not exists public.mbi_claims (
  id                    uuid primary key default gen_random_uuid(),
  number                bigint generated always as identity,
  policy_id             uuid not null references public.mbi_policies(id),
  owner_id              uuid not null references public.profiles(id),
  rego                  text not null,
  description           text not null,
  status                text not null default 'lodged',
  inspection_booking_id text,                          -- the $99 inspection (bookings.id)
  repair_total          numeric(10,2),                 -- the mechanic's quote
  insurer_pays          numeric(10,2),
  customer_pays         numeric(10,2),
  excess                numeric(10,2),
  decision_note         text,
  decided_by            text,
  decided_at            timestamptz,
  inspection_report     jsonb,                         -- the mechanic's findings; the quote can only follow these
  inspected_at          timestamptz,
  evidence              jsonb,                         -- the service history shown to the underwriter
  insurer_invoice_no    text,
  insurer_invoiced_at   timestamptz,
  insurer_paid_at       timestamptz,
  mechanic_paid_at      timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index if not exists mbi_claims_policy_idx on public.mbi_claims (policy_id);
create index if not exists mbi_claims_owner_idx  on public.mbi_claims (owner_id);
create index if not exists mbi_claims_status_idx on public.mbi_claims (status);

alter table public.mbi_settings enable row level security;
alter table public.mbi_policies enable row level security;
alter table public.mbi_claims   enable row level security;

commit;
