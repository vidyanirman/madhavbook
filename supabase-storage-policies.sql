-- Madhav Book Supabase Storage policies
-- Keep the existing public SELECT policy for bucket madhavbook-photos.
-- First add Firebase as a Third-Party Auth integration in Supabase:
-- Authentication > Third-Party Auth > Firebase, project ID: madhav-book-admin.
-- Firebase ID tokens are verified by Supabase after that integration is enabled.
-- The owner UID below is the existing owner UID from admin/config.js.
--
-- These policies allow either Firebase token role (anon by default, or
-- authenticated if a role claim is later added), but only for this exact UID.

create policy "Madhav Book owner can upload photos"
on storage.objects
for insert
to anon, authenticated
with check (
  bucket_id = 'madhavbook-photos'
  and (auth.jwt() ->> 'sub') = 'gFUvEIH1xxX5lr73PTnSNhw5Pz63'
);

create policy "Madhav Book owner can delete photos"
on storage.objects
for delete
to anon, authenticated
using (
  bucket_id = 'madhavbook-photos'
  and (auth.jwt() ->> 'sub') = 'gFUvEIH1xxX5lr73PTnSNhw5Pz63'
);
