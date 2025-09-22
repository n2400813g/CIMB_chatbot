create schema private;
insert into storage.buckets (id, name)
values ('files', 'files');

ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;

CREATE POLICY public_access_to_files
ON storage.buckets
FOR SELECT
USING (true);

create policy "Public Access"
on storage.objects for select
using ( bucket_id = 'files' );