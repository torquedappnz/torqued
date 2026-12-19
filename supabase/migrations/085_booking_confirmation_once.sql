-- 085: Remember that a booking's confirmation email has gone
--
-- So it is sent once, whichever server handles the request. Safe to run before or after
-- the code is deployed, and safe to run twice.

alter table public.bookings add column if not exists confirmation_sent_at timestamptz;
