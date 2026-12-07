-- Public read-only storage bucket for Fieldly Android (.apk) & Windows (.msix) installers.
-- Uploads/updates/deletes are restricted strictly to service_role (no public write policies).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('installers', 'installers', true, 52428800, null)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read access for installers" on storage.objects;
create policy "Public read access for installers"
  on storage.objects
  for select
  to public
  using (bucket_id = 'installers');
