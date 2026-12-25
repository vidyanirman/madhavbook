-- Madhav Book Supabase Storage policies
-- Keep the existing public SELECT policy for bucket madhavbook-photos.
-- Firebase must first be enabled as a Third-Party Auth provider in Supabase.
-- The Firebase UID below is the existing owner UID from admin/config.js.

create policy "Madhav Book owner can upload photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'madhavbook-photos'
  and (auth.jwt() ->> 'sub') = 'gFUvEIH1xxX5lr73PTnSNhw5Pz63'
);

create policy "Madhav Book owner can delete photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'madhavbook-photos'
  and (auth.jwt() ->> 'sub') = 'gFUvEIH1xxX5lr73PTnSNhw5Pz63'
);
