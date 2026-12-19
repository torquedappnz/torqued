-- 081: Signed-in users can't change their own role or subscription
--
-- The "update own profile" policy limits WHICH ROW a person can change, not which
-- columns. So anyone signed in could set role, subscription_active,
-- subscription_tier, review_status or email on their own row with the public key.
--
-- After this, the website can change only a person's name, phone and home location.
-- Everything else is written by the server (service role), which is unaffected.
-- Profiles are created by the sign-up trigger, never by the browser, and the
-- trigger no longer lets the person signing up choose their role: workshops are
-- made by the server's workshop sign-up.
--
-- Run AFTER the code is deployed: the older site sends email along with name and
-- phone after a booking, and that whole save would be refused. Safe to run twice.

begin;

revoke insert, update on public.profiles from public, anon, authenticated;
grant update (name, phone, home_location) on public.profiles to authenticated;

do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and cmd = 'INSERT'
  loop
    execute format('drop policy %I on public.profiles', p.policyname);
  end loop;
end $$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'User'),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

commit;
