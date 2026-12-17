-- 083: Bookings are written only by the server
--
-- The website and apps save bookings through the server (service role), which checks who
-- is asking and what may change. This removes direct writes with the public key. Reading
-- your own bookings is unchanged.
--
-- Run AFTER the code is deployed. Safe to run twice.

begin;

revoke insert, update, delete, truncate on public.bookings from public, anon, authenticated;

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'bookings' and cmd in ('INSERT', 'UPDATE', 'DELETE')
  loop
    execute format('drop policy %I on public.bookings', p.policyname);
  end loop;
end $$;

commit;
