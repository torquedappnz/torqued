-- 076: Stop the public (anon) key reading personal data
--
-- The anon key ships inside the website, so any row it can read is public. Three
-- tables let it read more than it should:
--   vehicles         every car's plate and owner_id ("Public rego lookup")
--   vehicle_history  every service record for every car ("read vehicle history")
--   profiles         every column of every workshop: email, owner name and phone,
--                    NZBN, Stripe subscription id ("Mechanic profiles are publicly readable")
--
-- After this, a signed-in person reads only their own rows. The app's lookups,
-- workshop list and public profiles go through the server (service role), which
-- bypasses these policies and returns only chosen fields, so they don't change.
--
-- Safe to run before or after the code deploy, and safe to run twice.

begin;

alter table public.vehicles        enable row level security;
alter table public.vehicle_history enable row level security;
alter table public.profiles        enable row level security;

-- Drop every read policy on these tables, whatever it was named in the dashboard.
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and cmd = 'SELECT'
      and tablename in ('vehicles', 'vehicle_history', 'profiles')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "Owners can read their vehicles"
  on public.vehicles for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can read their vehicle history"
  on public.vehicle_history for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Users can read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

-- Undo everything above if an "ALL" policy still leaves one of them open.
do $$
begin
  if exists (
    select 1 from pg_policies
    where schemaname = 'public' and cmd = 'ALL' and permissive = 'PERMISSIVE'
      and tablename in ('vehicles', 'vehicle_history', 'profiles')
      and btrim(coalesce(qual, 'true'), '() ') = 'true'
  ) then
    raise exception 'An ALL policy still makes vehicles, vehicle_history or profiles public. Remove it, then run this again.';
  end if;
end $$;

commit;
