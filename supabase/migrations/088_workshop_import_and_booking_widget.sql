-- 088: MechanicDesk import and the embeddable booking widget
--
-- Imported records belong to one workshop and hold other people's details, so they live in their
-- own tables — never in the shared `vehicles` / `vehicle_history` tables or in `bookings`.
-- Only the server (service role) can read or write the new tables.
-- Safe to run twice. Run it before using Import or Booking widget; nothing else depends on it.

begin;

-- ── Imports ──
create table if not exists public.migrations (
  id            uuid primary key default gen_random_uuid(),
  workshop_id   uuid not null references public.profiles(id) on delete cascade,
  source        text not null default 'mechanicdesk',
  status        text not null default 'draft'
    check (status in ('draft', 'uploaded', 'mapped', 'validated', 'importing', 'completed', 'failed', 'rolled_back')),
  range_start   date,
  range_end     date,
  stats         jsonb not null default '{}',
  error         text,
  created_by    uuid,
  authorised_at timestamptz,          -- when the workshop confirmed it may transfer this customer data
  authorised_by_email text,
  heartbeat_at  timestamptz,
  remind_at     timestamptz,
  purged_at     timestamptz,          -- raw files and staging rows removed (30 days after completion)
  created_at    timestamptz not null default now(),
  completed_at  timestamptz,
  rolled_back_at timestamptz
);
create index if not exists migrations_workshop on public.migrations (workshop_id, created_at desc);

create table if not exists public.migration_files (
  id               uuid primary key default gen_random_uuid(),
  migration_id     uuid not null references public.migrations(id) on delete cascade,
  storage_path     text not null,
  original_name    text not null,
  sheet_name       text not null,
  detected_category text not null,
  row_count        integer not null default 0,
  header_signature text not null,
  headers          jsonb not null default '[]',
  samples          jsonb not null default '[]',   -- first three rows, for the column mapper
  mapping          jsonb not null default '{}'
);

-- Column names only, shared between workshops so the next one doesn't have to map them again.
create table if not exists public.migration_column_maps (
  id               uuid primary key default gen_random_uuid(),
  source           text not null,
  category         text not null,
  header_signature text not null,
  mapping          jsonb not null,
  confirmed_count  integer not null default 1,
  unique (source, category, header_signature)
);

create table if not exists public.migration_staging_rows (
  id                uuid primary key default gen_random_uuid(),
  migration_id      uuid not null references public.migrations(id) on delete cascade,
  category          text not null,
  seq               integer not null,
  source_row_number integer not null,
  source_key        text not null,
  normalised        jsonb not null,
  links             jsonb not null default '{}',
  warnings          jsonb not null default '[]',
  target_id         uuid,
  created_target    boolean not null default false,
  filled            jsonb              -- blanks filled on a record that already existed, for undo
);
create unique index if not exists migration_staging_order on public.migration_staging_rows (migration_id, category, seq);

-- ── A workshop's own records ──
create table if not exists public.workshop_customers (
  id           uuid primary key default gen_random_uuid(),
  workshop_id  uuid not null references public.profiles(id) on delete cascade,
  name         text not null,
  company      text,
  phone        text,
  phone_other  text,
  email        text,
  address      text,
  notes        text,
  source_created_on date,
  account_type text not null default 'individual' check (account_type in ('individual', 'business')),
  on_account   boolean not null default false,
  default_discount_pct numeric(5,2) check (default_discount_pct between 0 and 100),
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);

create table if not exists public.workshop_vehicles (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  customer_id uuid references public.workshop_customers(id) on delete set null,
  rego text, vin text, make text, model text, year integer, colour text, odometer integer,
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);
create index if not exists workshop_vehicles_rego on public.workshop_vehicles (workshop_id, rego);

create table if not exists public.workshop_jobs (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  customer_id uuid references public.workshop_customers(id) on delete set null,
  vehicle_id uuid references public.workshop_vehicles(id) on delete set null,
  number text, rego text, date_in date, date_out date, status text, description text, mechanic_name text, odometer integer,
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);
create index if not exists workshop_jobs_vehicle on public.workshop_jobs (vehicle_id);

create table if not exists public.workshop_quotes (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  customer_id uuid references public.workshop_customers(id) on delete set null,
  vehicle_id uuid references public.workshop_vehicles(id) on delete set null,
  number text, rego text, issued_on date, status text, description text,
  total_cents bigint, total_ex_gst_cents bigint, gst_cents bigint,
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);
create index if not exists workshop_quotes_vehicle on public.workshop_quotes (vehicle_id);

create table if not exists public.workshop_invoices (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  customer_id uuid references public.workshop_customers(id) on delete set null,
  vehicle_id uuid references public.workshop_vehicles(id) on delete set null,
  job_id uuid references public.workshop_jobs(id) on delete set null,
  number text, rego text, issued_on date, paid_status text, description text,
  total_cents bigint, total_ex_gst_cents bigint, gst_cents bigint,
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);
create index if not exists workshop_invoices_vehicle on public.workshop_invoices (vehicle_id);

create table if not exists public.workshop_line_items (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  invoice_id uuid references public.workshop_invoices(id) on delete cascade,
  description text not null, qty numeric(12,3), unit_price_cents bigint, total_cents bigint,
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);
create index if not exists workshop_line_items_invoice on public.workshop_line_items (invoice_id);

create table if not exists public.workshop_job_types (
  id uuid primary key default gen_random_uuid(),
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  name text not null, description text,
  price_cents bigint check (price_cents >= 0),
  duration_minutes integer,
  online boolean not null default false,     -- offered in the booking widget
  source text, source_external_id text,
  migration_id uuid references public.migrations(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workshop_id, source, source_external_id)
);

-- Imported stock goes into the parts list workshops already use.
alter table public.mechanic_parts
  add column if not exists sku text,
  add column if not exists cost_price numeric(10,2),
  add column if not exists supplier_name text,
  add column if not exists source text,
  add column if not exists source_external_id text,
  add column if not exists migration_id uuid references public.migrations(id) on delete set null;
create unique index if not exists mechanic_parts_source on public.mechanic_parts (mechanic_id, source, source_external_id);

-- ── Booking widget ──
create table if not exists public.booking_widget_settings (
  workshop_id   uuid primary key references public.profiles(id) on delete cascade,
  slug          text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'),
  display_name  text not null,
  logo_url      text,
  primary_colour text not null default '#d61500',
  accent_colour text not null default '#150402',
  font_choice   text not null default 'system' check (font_choice in ('system', 'serif', 'rounded')),
  corner_style  text not null default 'rounded' check (corner_style in ('square', 'rounded', 'pill')),
  headline      text,
  subheadline   text,
  services_shown uuid[],                       -- null = every service marked online
  show_prices   boolean not null default true,
  require_deposit boolean not null default false,
  deposit_amount_cents integer check (deposit_amount_cents >= 0),
  allowed_domains text[] not null default '{}',
  enabled       boolean not null default false,
  updated_at    timestamptz not null default now()
);

-- For Stripe Connect and later finance providers. Nothing writes to it yet.
create table if not exists public.workshop_payment_providers (
  workshop_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  status text not null default 'pending',
  config jsonb not null default '{}',
  primary key (workshop_id, provider)
);

-- ── Server only ──
do $$
declare t text;
begin
  foreach t in array array['migrations', 'migration_files', 'migration_column_maps', 'migration_staging_rows',
    'workshop_customers', 'workshop_vehicles', 'workshop_jobs', 'workshop_quotes', 'workshop_invoices',
    'workshop_line_items', 'workshop_job_types', 'booking_widget_settings', 'workshop_payment_providers'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

-- Private bucket for the uploaded files. No policies: the server, and upload links it signs.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('migrations', 'migrations', false, 209715200)
    on conflict (id) do nothing;
  end if;
end $$;

commit;
