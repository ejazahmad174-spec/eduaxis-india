insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('current-affairs-pdfs', 'current-affairs-pdfs', true, 20971520, array['application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins can upload current affairs PDFs"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'current-affairs-pdfs'
  and is_admin()
);
