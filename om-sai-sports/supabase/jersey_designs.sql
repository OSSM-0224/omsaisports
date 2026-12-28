-- Jersey designs shown in cards + 3D viewer.
-- Run in Supabase SQL Editor after supabase/admin_users.sql (defines public.is_admin()).
create table if not exists public.jersey_designs (
  id uuid primary key default gen_random_uuid(),
  design_id text unique not null,
  title text not null,
  category text not null default 'sports',
  tag text default 'Jersey Design',
  thumb_url text not null default '',
  image_url text not null default '',
  accent text default '#ff5a00',
  sleeve_color text default '#ffffff',
  collar_color text default '#ffffff',
  placket_color text default '',
  silhouette text default 'athletic' check (silhouette in ('athletic','oversized','polo')),
  made_for text default '',
  season_year text default '2026',
  jersey_number text default '',
  colors text[] default '{}',
  specs text[] default '{}',
  is_new boolean default false,
  created_at timestamptz not null default now()
);

alter table public.jersey_designs enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.jersey_designs to anon, authenticated;
grant insert, update, delete on public.jersey_designs to authenticated;

create policy "Public can read jersey designs" on public.jersey_designs
for select to anon, authenticated
using (true);

drop policy if exists "Admin can insert jersey designs" on public.jersey_designs;
drop policy if exists "Admin insert jersey_designs" on public.jersey_designs;
create policy "Admin insert jersey_designs" on public.jersey_designs
for insert to authenticated
with check (public.is_admin());

drop policy if exists "Admin can update jersey designs" on public.jersey_designs;
drop policy if exists "Admin update jersey_designs" on public.jersey_designs;
create policy "Admin update jersey_designs" on public.jersey_designs
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admin can delete jersey designs" on public.jersey_designs;
drop policy if exists "Admin delete jersey_designs" on public.jersey_designs;
create policy "Admin delete jersey_designs" on public.jersey_designs
for delete to authenticated
using (public.is_admin());

create index if not exists jersey_designs_created_at_idx on public.jersey_designs(created_at desc);
