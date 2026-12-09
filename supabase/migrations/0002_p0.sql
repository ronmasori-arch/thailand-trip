-- P0 schema. Idempotent. No SECURITY DEFINER in public.
-- Apply after 0001_init.sql. Do not run the geocode backfill before this file.

alter table public.trips add column if not exists viewer_ids uuid[] not null default '{}';
create index if not exists trips_viewer_ids_idx on public.trips using gin (viewer_ids);

alter table public.activities add column if not exists geocode_status text;
alter table public.activities add column if not exists geocoded_at timestamptz;
alter table public.activities add column if not exists updated_at timestamptz not null default now();
alter table public.activities add column if not exists updated_by uuid default auth.uid();
alter table public.places add column if not exists geocode_status text;
alter table public.places add column if not exists geocoded_at timestamptz;
alter table public.places add column if not exists updated_at timestamptz not null default now();
alter table public.places add column if not exists updated_by uuid default auth.uid();
alter table public.places add column if not exists rating numeric;
alter table public.places add column if not exists price_level smallint;
alter table public.places add column if not exists source_url text;
alter table public.places add column if not exists verified_on date;
alter table public.places add column if not exists tags text[] not null default '{}';
alter table public.places add column if not exists list text not null default 'ideas';
alter table public.bookings add column if not exists updated_at timestamptz not null default now();
alter table public.bookings add column if not exists updated_by uuid default auth.uid();
alter table public.documents add column if not exists updated_at timestamptz not null default now();
alter table public.documents add column if not exists updated_by uuid default auth.uid();
alter table public.documents add column if not exists file_path text;
alter table public.documents add column if not exists size_bytes integer;
alter table public.expenses add column if not exists split_mode text not null default 'equal';
alter table public.expenses add column if not exists fx_rate numeric;
alter table public.expenses add column if not exists fx_base text;
alter table public.expenses add column if not exists fx_date date;
alter table public.expenses add column if not exists display_amount numeric;
alter table public.expenses add column if not exists receipt_url text;
alter table public.expense_splits add column if not exists share_weight numeric;
alter table public.trips add column if not exists budget_total numeric;
alter table public.trips add column if not exists budget_by_category jsonb not null default '{}'::jsonb;

alter table public.activities drop constraint if exists activities_geocode_status_check;
alter table public.activities add constraint activities_geocode_status_check check (geocode_status is null or geocode_status in ('ok', 'manual', 'not_found'));
alter table public.places drop constraint if exists places_geocode_status_check;
alter table public.places add constraint places_geocode_status_check check (geocode_status is null or geocode_status in ('ok', 'manual', 'not_found'));
alter table public.expenses drop constraint if exists expenses_split_mode_check;
alter table public.expenses add constraint expenses_split_mode_check check (split_mode in ('equal', 'exact', 'percent', 'shares'));

alter table public.trip_members drop constraint if exists trip_members_role_check;
alter table public.trip_members add constraint trip_members_role_check check (role in ('owner', 'member', 'viewer'));

create table if not exists public.trip_invites (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  email text,
  role text not null check (role in ('editor', 'viewer')),
  token_hash text not null unique,
  created_by uuid default auth.uid(),
  expires_at timestamptz not null,
  accepted_by uuid,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists trip_invites_trip_idx on public.trip_invites (trip_id);

create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  from_member uuid references public.trip_members (id) on delete set null,
  to_member uuid references public.trip_members (id) on delete set null,
  amount numeric not null,
  currency text not null,
  settled_on date,
  note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists settlements_trip_idx on public.settlements (trip_id);

create table if not exists public.local_prices (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  category text,
  item text not null,
  unit text,
  price_min numeric,
  price_max numeric,
  currency text not null default 'THB',
  as_of date,
  source_url text,
  verified_on date,
  evidence_note text,
  status text not null default 'unverified' check (status in ('verified', 'unverified')),
  position integer not null default 0,
  constraint local_prices_verified_source check (status <> 'verified' or (source_url is not null and verified_on is not null))
);
create index if not exists local_prices_trip_idx on public.local_prices (trip_id, stop_id);

create table if not exists public.scam_warnings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  title text not null,
  description text,
  how_to_avoid text,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  source_url text,
  verified_on date,
  status text not null default 'unverified' check (status in ('verified', 'unverified')),
  constraint scam_warnings_verified_source check (status <> 'verified' or (source_url is not null and verified_on is not null))
);
create index if not exists scam_warnings_trip_idx on public.scam_warnings (trip_id, stop_id);

create table if not exists public.israeli_services (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  kind text not null check (kind in ('chabad', 'kosher_food', 'kosher_shop', 'embassy', 'emergency', 'other')),
  name text not null,
  address text,
  lat double precision,
  lng double precision,
  phone text,
  hours_note text,
  link text,
  source_url text,
  verified_on date,
  status text not null default 'unverified' check (status in ('verified', 'unverified')),
  constraint israeli_services_verified_source check (status <> 'verified' or (source_url is not null and verified_on is not null))
);
create index if not exists israeli_services_trip_idx on public.israeli_services (trip_id, stop_id);

create table if not exists public.travel_advisories (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  country text not null,
  level integer,
  summary text,
  regions jsonb not null default '[]'::jsonb,
  source_url text,
  as_of date
);
create index if not exists travel_advisories_trip_idx on public.travel_advisories (trip_id);

create table if not exists public.checklists (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null,
  kind text not null default 'todo'
);
create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  checklist_id uuid not null references public.checklists (id) on delete cascade,
  text text not null,
  done boolean not null default false,
  assigned_to uuid,
  position integer not null default 0
);
create index if not exists checklist_items_list_idx on public.checklist_items (checklist_id, position);

drop trigger if exists activities_updated_at on public.activities;
create trigger activities_updated_at before update on public.activities for each row execute function public.set_updated_at();
drop trigger if exists places_updated_at on public.places;
create trigger places_updated_at before update on public.places for each row execute function public.set_updated_at();
drop trigger if exists bookings_updated_at on public.bookings;
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();
drop trigger if exists documents_updated_at on public.documents;
create trigger documents_updated_at before update on public.documents for each row execute function public.set_updated_at();

-- Viewers can read a trip. Writes stay with the owner and editors in member_ids.
drop policy if exists trips_select on public.trips;
create policy trips_select on public.trips
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (select auth.uid()) = any (member_ids)
    or (select auth.uid()) = any (viewer_ids)
  );

-- Child reads follow trips RLS, so a viewer of the trip can read and a stranger cannot.
drop policy if exists stops_select on public.stops;
create policy stops_select on public.stops for select to authenticated
  using (exists (select 1 from public.trips t where t.id = stops.trip_id));
drop policy if exists lodging_select on public.lodging_options;
create policy lodging_select on public.lodging_options for select to authenticated
  using (exists (select 1 from public.trips t where t.id = lodging_options.trip_id));
drop policy if exists places_select on public.places;
create policy places_select on public.places for select to authenticated
  using (exists (select 1 from public.trips t where t.id = places.trip_id));
drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings for select to authenticated
  using (exists (select 1 from public.trips t where t.id = bookings.trip_id));
drop policy if exists activities_select on public.activities;
create policy activities_select on public.activities for select to authenticated
  using (exists (select 1 from public.trips t where t.id = activities.trip_id));
drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses for select to authenticated
  using (exists (select 1 from public.trips t where t.id = expenses.trip_id));
drop policy if exists splits_select on public.expense_splits;
create policy splits_select on public.expense_splits for select to authenticated
  using (exists (select 1 from public.trips t where t.id = expense_splits.trip_id));
drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents for select to authenticated
  using (exists (select 1 from public.trips t where t.id = documents.trip_id));

alter table public.trip_invites enable row level security;
alter table public.settlements enable row level security;
alter table public.local_prices enable row level security;
alter table public.scam_warnings enable row level security;
alter table public.israeli_services enable row level security;
alter table public.travel_advisories enable row level security;
alter table public.checklists enable row level security;
alter table public.checklist_items enable row level security;

revoke all on table public.trip_invites, public.settlements, public.local_prices, public.scam_warnings,
  public.israeli_services, public.travel_advisories, public.checklists, public.checklist_items
  from public, anon;
grant select, insert, update, delete on table public.trip_invites, public.settlements, public.local_prices,
  public.scam_warnings, public.israeli_services, public.travel_advisories, public.checklists, public.checklist_items
  to authenticated;

drop policy if exists trip_invites_select on public.trip_invites;
create policy trip_invites_select on public.trip_invites for select to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_invites.trip_id and t.owner_id = (select auth.uid())));
drop policy if exists trip_invites_insert on public.trip_invites;
create policy trip_invites_insert on public.trip_invites for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = trip_invites.trip_id and t.owner_id = (select auth.uid())));
drop policy if exists trip_invites_delete on public.trip_invites;
create policy trip_invites_delete on public.trip_invites for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_invites.trip_id and t.owner_id = (select auth.uid())));

-- Shared editor write: owner or member_ids. Viewers are not in member_ids.
drop policy if exists settlements_select on public.settlements;
create policy settlements_select on public.settlements for select to authenticated
  using (exists (select 1 from public.trips t where t.id = settlements.trip_id));
drop policy if exists settlements_insert on public.settlements;
create policy settlements_insert on public.settlements for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = settlements.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists settlements_update on public.settlements;
create policy settlements_update on public.settlements for update to authenticated
  using (exists (select 1 from public.trips t where t.id = settlements.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = settlements.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists settlements_delete on public.settlements;
create policy settlements_delete on public.settlements for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = settlements.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists local_prices_select on public.local_prices;
create policy local_prices_select on public.local_prices for select to authenticated
  using (exists (select 1 from public.trips t where t.id = local_prices.trip_id));
drop policy if exists local_prices_insert on public.local_prices;
create policy local_prices_insert on public.local_prices for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = local_prices.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists local_prices_update on public.local_prices;
create policy local_prices_update on public.local_prices for update to authenticated
  using (exists (select 1 from public.trips t where t.id = local_prices.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = local_prices.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists local_prices_delete on public.local_prices;
create policy local_prices_delete on public.local_prices for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = local_prices.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists scam_warnings_select on public.scam_warnings;
create policy scam_warnings_select on public.scam_warnings for select to authenticated
  using (exists (select 1 from public.trips t where t.id = scam_warnings.trip_id));
drop policy if exists scam_warnings_insert on public.scam_warnings;
create policy scam_warnings_insert on public.scam_warnings for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = scam_warnings.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists scam_warnings_update on public.scam_warnings;
create policy scam_warnings_update on public.scam_warnings for update to authenticated
  using (exists (select 1 from public.trips t where t.id = scam_warnings.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = scam_warnings.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists scam_warnings_delete on public.scam_warnings;
create policy scam_warnings_delete on public.scam_warnings for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = scam_warnings.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists israeli_services_select on public.israeli_services;
create policy israeli_services_select on public.israeli_services for select to authenticated
  using (exists (select 1 from public.trips t where t.id = israeli_services.trip_id));
drop policy if exists israeli_services_insert on public.israeli_services;
create policy israeli_services_insert on public.israeli_services for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = israeli_services.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists israeli_services_update on public.israeli_services;
create policy israeli_services_update on public.israeli_services for update to authenticated
  using (exists (select 1 from public.trips t where t.id = israeli_services.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = israeli_services.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists israeli_services_delete on public.israeli_services;
create policy israeli_services_delete on public.israeli_services for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = israeli_services.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists travel_advisories_select on public.travel_advisories;
create policy travel_advisories_select on public.travel_advisories for select to authenticated
  using (exists (select 1 from public.trips t where t.id = travel_advisories.trip_id));
drop policy if exists travel_advisories_insert on public.travel_advisories;
create policy travel_advisories_insert on public.travel_advisories for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = travel_advisories.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists travel_advisories_update on public.travel_advisories;
create policy travel_advisories_update on public.travel_advisories for update to authenticated
  using (exists (select 1 from public.trips t where t.id = travel_advisories.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = travel_advisories.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists travel_advisories_delete on public.travel_advisories;
create policy travel_advisories_delete on public.travel_advisories for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = travel_advisories.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists checklists_select on public.checklists;
create policy checklists_select on public.checklists for select to authenticated
  using (exists (select 1 from public.trips t where t.id = checklists.trip_id));
drop policy if exists checklists_insert on public.checklists;
create policy checklists_insert on public.checklists for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = checklists.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists checklists_update on public.checklists;
create policy checklists_update on public.checklists for update to authenticated
  using (exists (select 1 from public.trips t where t.id = checklists.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = checklists.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists checklists_delete on public.checklists;
create policy checklists_delete on public.checklists for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = checklists.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists checklist_items_select on public.checklist_items;
create policy checklist_items_select on public.checklist_items for select to authenticated
  using (exists (select 1 from public.trips t where t.id = checklist_items.trip_id));
drop policy if exists checklist_items_insert on public.checklist_items;
create policy checklist_items_insert on public.checklist_items for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = checklist_items.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists checklist_items_update on public.checklist_items;
create policy checklist_items_update on public.checklist_items for update to authenticated
  using (exists (select 1 from public.trips t where t.id = checklist_items.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = checklist_items.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists checklist_items_delete on public.checklist_items;
create policy checklist_items_delete on public.checklist_items for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = checklist_items.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
