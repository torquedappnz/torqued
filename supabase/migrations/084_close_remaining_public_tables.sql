-- 084: Close the tables 076 didn't cover
--
-- The anon key ships inside the website. No earlier migration turns row level
-- security on for the tables below, so unless it was switched on in the dashboard,
-- that key can read AND change them: inspection reports with customer emails,
-- history approval links, email verification codes, privacy requests, workshop
-- documents and availability. `reviews` had a read-everything policy, which
-- includes each reviewer's email and name.
--
-- The website never touches these tables directly; the server uses the service
-- role, which is unaffected. Safe to run before or after a deploy, and twice.

begin;

do $$
declare t text; p record;
begin
  foreach t in array array[
    'booking_notes', 'history_access_links', 'mechanic_availability', 'mechanic_closed_periods',
    'mechanic_document_requests', 'mechanic_documents', 'mechanic_email_verifications',
    'ppi_inspections', 'privacy_requests', 'vehicle_photos', 'reviews'
  ] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('alter table public.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

commit;
