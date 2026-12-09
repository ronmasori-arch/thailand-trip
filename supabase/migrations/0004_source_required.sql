-- New local prices, scam warnings, and Israeli-layer rows need a source URL.
-- NOT VALID so rows already stored without a source stay in place and are flagged in the app.

alter table public.local_prices drop constraint if exists local_prices_source_required;
alter table public.local_prices add constraint local_prices_source_required
  check (source_url is not null and btrim(source_url) <> '') not valid;

alter table public.scam_warnings drop constraint if exists scam_warnings_source_required;
alter table public.scam_warnings add constraint scam_warnings_source_required
  check (source_url is not null and btrim(source_url) <> '') not valid;

alter table public.israeli_services drop constraint if exists israeli_services_source_required;
alter table public.israeli_services add constraint israeli_services_source_required
  check (source_url is not null and btrim(source_url) <> '') not valid;

drop policy if exists trip_docs_delete on storage.objects;
create policy trip_docs_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'trip-docs'
    and exists (
      select 1 from public.trips t
      where t.id::text = (storage.foldername(name))[1]
        and (t.owner_id = (select auth.uid()) or (select auth.uid()) = any (t.member_ids))
    )
  );
