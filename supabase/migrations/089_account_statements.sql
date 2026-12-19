-- 089: Monthly account statements for business accounts
--
-- Adds the per-account switch (on by default) and a record of which month's statement has
-- been sent, so each goes once. Nothing is emailed automatically until this has run.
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
alter table public.account_statements enable row level security;
revoke all on public.account_statements from public, anon, authenticated;
grant select, insert, update, delete on public.account_statements to service_role;

commit;
