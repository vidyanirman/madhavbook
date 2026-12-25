# Madhav Book Admin — Phase 1

Light-theme, invite-only admin foundation for the existing GitHub Pages site.

## Files
- `index.html` — admin sign-in screen
- `app.js` — Supabase email/password sign-in and role gate
- `config.js` — public Supabase project URL and anon/publishable key placeholders
- `admin.css` — responsive light UI
- `supabase/schema.sql` — initial database schema and Row Level Security policies

## Setup
1. Create a Supabase project.
2. In Authentication settings, disable public sign-ups. Admins must be invited by the project owner.
3. Open SQL Editor and run `supabase/schema.sql`.
4. Copy the Project URL and anon/publishable key into `config.js`. Never use the service_role key in browser code.
5. In Supabase Auth, invite the owner by email. After the invite is accepted and the profile row exists, promote that account using the SQL below:
   ```sql
   update public.profiles
   set role = 'owner', display_name = 'Madhav Book Owner'
   where id = (select id from auth.users where email = 'OWNER_EMAIL_HERE');
   ```
6. Owner invites the developer from Supabase Auth. After the developer accepts, the owner grants developer role:
   ```sql
   update public.profiles
   set role = 'developer', display_name = 'Developer'
   where id = (select id from auth.users where email = 'DEVELOPER_EMAIL_HERE');
   ```
7. Publish the `admin/` folder using the same GitHub Pages deployment as the main site.

## Security notes
- Only the Supabase anon/publishable key belongs in `config.js`; it is not a secret.
- Never expose the Supabase service_role key or Cloudinary API secret in browser files.
- RLS is enabled on all application tables. Public read policies expose only active storefront content (and approved reviews); order/customer records require an approved admin role.
- New invited users are created with role `pending`. They cannot access admin data until the owner grants an approved role.
- Owner is the only role allowed to change profile roles through the database policy.

## Phase 1 boundary
This phase establishes the database, access-control foundation and sign-in gate. Product editing, media uploads, CMS screens and order workflows are later phases. The current website frontend is not changed by this admin folder.
