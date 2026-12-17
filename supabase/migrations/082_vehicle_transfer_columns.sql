-- Vehicle transfer invites (My Garage → Transfer) store the pending invite on the vehicle.
-- The code has used these columns for a while but no migration ever created them.
-- Safe to run more than once.
alter table public.vehicles add column if not exists pending_transfer_email text;
alter table public.vehicles add column if not exists pending_transfer_token text;
alter table public.vehicles add column if not exists pending_transfer_expires_at timestamptz;
