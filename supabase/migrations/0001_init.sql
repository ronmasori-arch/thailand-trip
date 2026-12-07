-- Platform schema for the Thailand trip planner.
-- Project: https://vwzhsouhhdtkqvwqskwx.supabase.co
-- Run this file first, in the Supabase SQL editor. It is idempotent.
-- No function in public is SECURITY DEFINER.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon;
grant execute on function public.set_updated_at() to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  locale text not null default 'he',
  home_country text not null default 'IL',
  created_at timestamptz not null default now()
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  destination text,
  start_date date,
  end_date date,
  currency text not null default 'THB',
  visibility text not null default 'private' check (visibility in ('private', 'members')),
  member_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trip_members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  display_name text not null,
  role text not null default 'member' check (role in ('owner', 'member')),
  email text,
  left_on date,
  notes text,
  created_at timestamptz not null default now(),
  unique (trip_id, display_name)
);

create table if not exists public.stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  slug text not null,
  name text not null,
  place text,
  arrive_on date,
  depart_on date,
  nights integer,
  lat double precision,
  lng double precision,
  position integer not null default 0,
  state text,
  who text,
  line text,
  notes text,
  unique (trip_id, slug)
);

create table if not exists public.lodging_options (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid not null references public.stops (id) on delete cascade,
  source text not null check (source in ('enriched', 'catalog', 'plan')),
  name text not null,
  slug text,
  booking_url text,
  total_thb numeric,
  nights integer,
  per_night_thb numeric,
  currency text,
  room_type text,
  beds text,
  beds_note text,
  no_rooms integer,
  rating numeric,
  reviews integer,
  free_cancellation boolean,
  free_cancellation_until text,
  taxes_note text,
  area text,
  distance_note text,
  lat double precision,
  lng double precision,
  image_url text,
  maps_url text,
  nav_url text,
  category text,
  availability text,
  note_he text,
  seen_at date,
  position integer not null default 0,
  raw jsonb not null default '{}'::jsonb
);

create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  kind text,
  name text not null,
  area text,
  lat double precision,
  lng double precision,
  link text,
  notes text,
  position integer not null default 0
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  lodging_option_id uuid references public.lodging_options (id) on delete set null,
  type text not null check (type in (
    'lodging', 'tour', 'transfer', 'flight', 'car', 'insurance',
    'restaurant', 'cafe', 'sunset', 'party', 'esim', 'lounge', 'luggage', 'visa', 'other'
  )),
  status text not null default 'idea' check (status in ('idea', 'shortlisted', 'booked', 'paid', 'cancelled')),
  title text not null,
  price numeric,
  currency text,
  partner text,
  link text,
  starts_on date,
  ends_on date,
  notes text,
  position integer not null default 0
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  day date,
  start_time text,
  kind text,
  title text not null,
  place text,
  lat double precision,
  lng double precision,
  link text,
  notes text,
  position integer not null default 0
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  paid_by uuid references public.trip_members (id) on delete set null,
  title text not null,
  amount numeric not null,
  currency text not null default 'ILS',
  spent_on date,
  category text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  expense_id uuid not null references public.expenses (id) on delete cascade,
  member_id uuid not null references public.trip_members (id) on delete cascade,
  share_amount numeric not null,
  unique (expense_id, member_id)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  member_id uuid references public.trip_members (id) on delete set null,
  kind text not null,
  title text not null,
  reference text,
  link text,
  issued_on date,
  expires_on date,
  notes text
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists trips_owner_idx on public.trips (owner_id);
create index if not exists trips_member_ids_idx on public.trips using gin (member_ids);
create index if not exists trip_members_trip_idx on public.trip_members (trip_id);
create index if not exists trip_members_user_idx on public.trip_members (user_id);
create index if not exists stops_trip_idx on public.stops (trip_id, position);
create index if not exists lodging_stop_idx on public.lodging_options (stop_id, source, total_thb);
create index if not exists lodging_trip_idx on public.lodging_options (trip_id);
create index if not exists places_trip_idx on public.places (trip_id);
create index if not exists bookings_trip_idx on public.bookings (trip_id, type);
create index if not exists activities_trip_day_idx on public.activities (trip_id, day, position);
create index if not exists expenses_trip_idx on public.expenses (trip_id);
create index if not exists expense_splits_expense_idx on public.expense_splits (expense_id);
create index if not exists documents_trip_idx on public.documents (trip_id);

drop trigger if exists trips_updated_at on public.trips;
create trigger trips_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Privileges. The API roles do not get a bypass. anon has no table access.
-- ---------------------------------------------------------------------------

revoke all on table public.profiles, public.trips, public.trip_members, public.stops,
  public.lodging_options, public.places, public.bookings, public.activities,
  public.expenses, public.expense_splits, public.documents
  from public, anon;

grant select, insert, update, delete on table public.profiles, public.trips, public.trip_members, public.stops,
  public.lodging_options, public.places, public.bookings, public.activities,
  public.expenses, public.expense_splits, public.documents
  to authenticated;

-- ---------------------------------------------------------------------------
-- RLS. Child policies read trips. Trip policies do not read child tables.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.stops enable row level security;
alter table public.lodging_options enable row level security;
alter table public.places enable row level security;
alter table public.bookings enable row level security;
alter table public.activities enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.documents enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.trips t
      where (
        t.owner_id = (select auth.uid())
        or (select auth.uid()) = any (t.member_ids)
      )
      and (
        t.owner_id = profiles.id
        or profiles.id = any (t.member_ids)
      )
    )
  );

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles
  for delete to authenticated
  using (id = (select auth.uid()));

-- trips
drop policy if exists trips_select on public.trips;
create policy trips_select on public.trips
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (select auth.uid()) = any (member_ids)
  );

drop policy if exists trips_insert on public.trips;
create policy trips_insert on public.trips
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists trips_update on public.trips;
create policy trips_update on public.trips
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists trips_delete on public.trips;
create policy trips_delete on public.trips
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- trip members: any member of the trip can read the roster. Only the owner writes it.
drop policy if exists trip_members_select on public.trip_members;
create policy trip_members_select on public.trip_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and (
          t.owner_id = (select auth.uid())
          or (select auth.uid()) = any (t.member_ids)
        )
    )
  );

drop policy if exists trip_members_insert on public.trip_members;
create policy trip_members_insert on public.trip_members
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and t.owner_id = (select auth.uid())
    )
  );

drop policy if exists trip_members_update on public.trip_members;
create policy trip_members_update on public.trip_members
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and t.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and t.owner_id = (select auth.uid())
    )
  );

drop policy if exists trip_members_delete on public.trip_members;
create policy trip_members_delete on public.trip_members
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = trip_members.trip_id
        and t.owner_id = (select auth.uid())
    )
  );

-- Shared shape for trip-owned rows. Members and the owner can read and write.
-- trips policies do not query these tables, so this lookup does not recurse.

drop policy if exists stops_select on public.stops;
create policy stops_select on public.stops
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = stops.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists stops_insert on public.stops;
create policy stops_insert on public.stops
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = stops.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists stops_update on public.stops;
create policy stops_update on public.stops
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = stops.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = stops.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists stops_delete on public.stops;
create policy stops_delete on public.stops
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = stops.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists lodging_select on public.lodging_options;
create policy lodging_select on public.lodging_options
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = lodging_options.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists lodging_insert on public.lodging_options;
create policy lodging_insert on public.lodging_options
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = lodging_options.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists lodging_update on public.lodging_options;
create policy lodging_update on public.lodging_options
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = lodging_options.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = lodging_options.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists lodging_delete on public.lodging_options;
create policy lodging_delete on public.lodging_options
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = lodging_options.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists places_select on public.places;
create policy places_select on public.places
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = places.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists places_insert on public.places;
create policy places_insert on public.places
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = places.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists places_update on public.places;
create policy places_update on public.places
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = places.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = places.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists places_delete on public.places;
create policy places_delete on public.places
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = places.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = bookings.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists bookings_insert on public.bookings;
create policy bookings_insert on public.bookings
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = bookings.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists bookings_update on public.bookings;
create policy bookings_update on public.bookings
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = bookings.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = bookings.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists bookings_delete on public.bookings;
create policy bookings_delete on public.bookings
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = bookings.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists activities_select on public.activities;
create policy activities_select on public.activities
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = activities.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists activities_insert on public.activities;
create policy activities_insert on public.activities
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = activities.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists activities_update on public.activities;
create policy activities_update on public.activities
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = activities.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = activities.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists activities_delete on public.activities;
create policy activities_delete on public.activities
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = activities.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = expenses.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = expenses.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = expenses.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = expenses.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists expenses_delete on public.expenses;
create policy expenses_delete on public.expenses
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = expenses.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists splits_select on public.expense_splits;
create policy splits_select on public.expense_splits
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = expense_splits.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists splits_insert on public.expense_splits;
create policy splits_insert on public.expense_splits
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = expense_splits.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists splits_update on public.expense_splits;
create policy splits_update on public.expense_splits
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = expense_splits.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = expense_splits.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists splits_delete on public.expense_splits;
create policy splits_delete on public.expense_splits
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = expense_splits.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );

drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents
  for select to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = documents.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists documents_insert on public.documents;
create policy documents_insert on public.documents
  for insert to authenticated
  with check (
    exists (
      select 1 from public.trips t
      where t.id = documents.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists documents_update on public.documents;
create policy documents_update on public.documents
  for update to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = documents.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  )
  with check (
    exists (
      select 1 from public.trips t
      where t.id = documents.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents
  for delete to authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = documents.trip_id
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
