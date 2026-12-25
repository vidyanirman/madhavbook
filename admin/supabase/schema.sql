-- Madhav Book Admin Phase 1
-- Run in Supabase SQL Editor after creating the project.
-- Keep public sign-ups disabled. Invite users from Supabase Auth only.

create extension if not exists pgcrypto;

do $$ begin
  create type public.admin_role as enum ('pending', 'owner', 'developer');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role public.admin_role not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''), 'pending')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.has_admin_role(allowed_roles public.admin_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = any(allowed_roles)
  );
$$;

alter table public.profiles enable row level security;

drop policy if exists "Profiles: read own or owner" on public.profiles;
create policy "Profiles: read own or owner"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.has_admin_role(array['owner']::public.admin_role[]));

drop policy if exists "Profiles: owner manages roles" on public.profiles;
create policy "Profiles: owner manages roles"
on public.profiles for update to authenticated
using (public.has_admin_role(array['owner']::public.admin_role[]))
with check (public.has_admin_role(array['owner']::public.admin_role[]));

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  price numeric(10,2) not null default 0 check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= 0),
  image_url text,
  image_public_id text,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  href text not null,
  description text not null default '',
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title text not null default '',
  body text not null default '',
  settings jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  image_url text not null,
  link_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  phone text not null,
  address text not null default '',
  status text not null default 'pending'
    check (status in ('pending','confirmed','packed','shipped','delivered','cancelled')),
  subtotal numeric(10,2) not null default 0 check (subtotal >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total numeric(10,2) not null default 0 check (total >= 0),
  payment_method text,
  payment_status text not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  line_total numeric(10,2) not null check (line_total >= 0)
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_value numeric(10,2) not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  review_text text not null default '',
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- RLS defaults: public can read active storefront content; only approved admins can manage it.
do $$
declare t text;
begin
  foreach t in array array['categories','products','portals','homepage_sections','banners','orders','order_items','coupons','reviews','site_settings','audit_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

drop policy if exists "Public reads active categories" on public.categories;
create policy "Public reads active categories" on public.categories for select to anon, authenticated using (is_active or public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Public reads active products" on public.products;
create policy "Public reads active products" on public.products for select to anon, authenticated using (is_active or public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Public reads active portals" on public.portals;
create policy "Public reads active portals" on public.portals for select to anon, authenticated using (is_active or public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage portals" on public.portals;
create policy "Admins manage portals" on public.portals for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Public reads active homepage sections" on public.homepage_sections;
create policy "Public reads active homepage sections" on public.homepage_sections for select to anon, authenticated using (is_active or public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage homepage sections" on public.homepage_sections;
create policy "Admins manage homepage sections" on public.homepage_sections for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Public reads active banners" on public.banners;
create policy "Public reads active banners" on public.banners for select to anon, authenticated using (is_active or public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage banners" on public.banners;
create policy "Admins manage banners" on public.banners for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders" on public.orders for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items" on public.order_items for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons" on public.coupons for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Public reads approved reviews" on public.reviews;
create policy "Public reads approved reviews" on public.reviews for select to anon, authenticated using (is_approved or public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins manage reviews" on public.reviews;
create policy "Admins manage reviews" on public.reviews for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Public reads site settings" on public.site_settings;
create policy "Public reads site settings" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings" on public.site_settings for all to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[])) with check (public.has_admin_role(array['owner','developer']::public.admin_role[]));

drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs" on public.audit_logs for select to authenticated using (public.has_admin_role(array['owner','developer']::public.admin_role[]));
drop policy if exists "Admins insert own audit logs" on public.audit_logs;
create policy "Admins insert own audit logs" on public.audit_logs for insert to authenticated with check (actor_id = (select auth.uid()) and public.has_admin_role(array['owner','developer']::public.admin_role[]));

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_sort_idx on public.products(is_active, sort_order);
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists order_items_order_idx on public.order_items(order_id);
