-- P1 tables. Idempotent. No SECURITY DEFINER in public.
-- Apply after 0002_p0.sql. Do not run this against production from the app.

alter table public.activities add column if not exists alt_of uuid references public.activities (id) on delete set null;

create table if not exists public.booking_rooms (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  name text not null,
  price numeric,
  currency text not null default 'THB',
  capacity integer
);
create index if not exists booking_rooms_trip_idx on public.booking_rooms (trip_id);

create table if not exists public.booking_room_members (
  room_id uuid not null references public.booking_rooms (id) on delete cascade,
  member_id uuid not null,
  weight numeric not null default 1,
  primary key (room_id, member_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  entity text not null,
  entity_id uuid not null,
  author uuid default auth.uid(),
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists comments_entity_idx on public.comments (trip_id, entity, entity_id);

create table if not exists public.votes (
  trip_id uuid not null references public.trips (id) on delete cascade,
  entity text not null,
  entity_id uuid not null,
  member_id uuid not null,
  value smallint not null check (value in (-1, 1)),
  primary key (entity, entity_id, member_id)
);

create table if not exists public.trip_shares (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid default auth.uid()
);
create index if not exists trip_shares_trip_idx on public.trip_shares (trip_id);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid default auth.uid(),
  due_at timestamptz,
  text text not null,
  source text
);
create index if not exists reminders_trip_idx on public.reminders (trip_id);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid references public.stops (id) on delete set null,
  author uuid default auth.uid(),
  taken_at timestamptz not null default now(),
  body text,
  photo_paths text[] not null default '{}'
);
create index if not exists journal_entries_trip_idx on public.journal_entries (trip_id);

insert into storage.buckets (id, name, public)
values ('trip-docs', 'trip-docs', false)
on conflict (id) do nothing;

alter table public.booking_rooms enable row level security;
alter table public.booking_room_members enable row level security;
alter table public.comments enable row level security;
alter table public.votes enable row level security;
alter table public.trip_shares enable row level security;
alter table public.reminders enable row level security;
alter table public.journal_entries enable row level security;

revoke all on table public.booking_rooms, public.booking_room_members, public.comments, public.votes,
  public.trip_shares, public.reminders, public.journal_entries from public, anon;
grant select, insert, update, delete on table public.booking_rooms, public.booking_room_members, public.comments,
  public.votes, public.trip_shares, public.reminders, public.journal_entries to authenticated;

-- Readers follow trips RLS. Writers must be owner or editor.
drop policy if exists booking_rooms_select on public.booking_rooms;
create policy booking_rooms_select on public.booking_rooms for select to authenticated
  using (exists (select 1 from public.trips t where t.id = booking_rooms.trip_id));
drop policy if exists booking_rooms_insert on public.booking_rooms;
create policy booking_rooms_insert on public.booking_rooms for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = booking_rooms.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists booking_rooms_update on public.booking_rooms;
create policy booking_rooms_update on public.booking_rooms for update to authenticated
  using (exists (select 1 from public.trips t where t.id = booking_rooms.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))))
  with check (exists (select 1 from public.trips t where t.id = booking_rooms.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists booking_rooms_delete on public.booking_rooms;
create policy booking_rooms_delete on public.booking_rooms for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = booking_rooms.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists booking_room_members_select on public.booking_room_members;
create policy booking_room_members_select on public.booking_room_members for select to authenticated
  using (exists (select 1 from public.booking_rooms r join public.trips t on t.id = r.trip_id where r.id = booking_room_members.room_id));
drop policy if exists booking_room_members_insert on public.booking_room_members;
create policy booking_room_members_insert on public.booking_room_members for insert to authenticated
  with check (exists (select 1 from public.booking_rooms r join public.trips t on t.id = r.trip_id where r.id = booking_room_members.room_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists booking_room_members_delete on public.booking_room_members;
create policy booking_room_members_delete on public.booking_room_members for delete to authenticated
  using (exists (select 1 from public.booking_rooms r join public.trips t on t.id = r.trip_id where r.id = booking_room_members.room_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments for select to authenticated
  using (exists (select 1 from public.trips t where t.id = comments.trip_id));
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = comments.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete to authenticated
  using (exists (select 1 from public.trips t where t.id = comments.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));

drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes for select to authenticated
  using (exists (select 1 from public.trips t where t.id = votes.trip_id));
drop policy if exists votes_insert on public.votes;
create policy votes_insert on public.votes for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = votes.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists votes_update on public.votes;
create policy votes_update on public.votes for update to authenticated
  using (member_id = (select auth.uid()))
  with check (member_id = (select auth.uid()));
drop policy if exists votes_delete on public.votes;
create policy votes_delete on public.votes for delete to authenticated
  using (member_id = (select auth.uid()));

drop policy if exists trip_shares_select on public.trip_shares;
create policy trip_shares_select on public.trip_shares for select to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_shares.trip_id and t.owner_id = (select auth.uid())));
drop policy if exists trip_shares_insert on public.trip_shares;
create policy trip_shares_insert on public.trip_shares for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = trip_shares.trip_id and t.owner_id = (select auth.uid())));
drop policy if exists trip_shares_update on public.trip_shares;
create policy trip_shares_update on public.trip_shares for update to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_shares.trip_id and t.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.trips t where t.id = trip_shares.trip_id and t.owner_id = (select auth.uid())));

drop policy if exists reminders_select on public.reminders;
create policy reminders_select on public.reminders for select to authenticated
  using (exists (select 1 from public.trips t where t.id = reminders.trip_id));
drop policy if exists reminders_insert on public.reminders;
create policy reminders_insert on public.reminders for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = reminders.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists reminders_delete on public.reminders;
create policy reminders_delete on public.reminders for delete to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.trips t where t.id = reminders.trip_id and t.owner_id = (select auth.uid())));

drop policy if exists journal_select on public.journal_entries;
create policy journal_select on public.journal_entries for select to authenticated
  using (exists (select 1 from public.trips t where t.id = journal_entries.trip_id));
drop policy if exists journal_insert on public.journal_entries;
create policy journal_insert on public.journal_entries for insert to authenticated
  with check (exists (select 1 from public.trips t where t.id = journal_entries.trip_id and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))));
drop policy if exists journal_delete on public.journal_entries;
create policy journal_delete on public.journal_entries for delete to authenticated
  using (author = (select auth.uid()) or exists (select 1 from public.trips t where t.id = journal_entries.trip_id and t.owner_id = (select auth.uid())));

drop policy if exists trip_docs_read on storage.objects;
create policy trip_docs_read on storage.objects for select to authenticated
  using (
    bucket_id = 'trip-docs'
    and exists (
      select 1 from public.trips t
      where t.id::text = (storage.foldername(name))[1]
    )
  );
drop policy if exists trip_docs_write on storage.objects;
create policy trip_docs_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'trip-docs'
    and exists (
      select 1 from public.trips t
      where t.id::text = (storage.foldername(name))[1]
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
