-- Jersey designs shown in cards + 3D viewer. Run in Supabase SQL Editor.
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

create policy "Admin can insert jersey designs" on public.jersey_designs
for insert to authenticated
with check (true);

create policy "Admin can update jersey designs" on public.jersey_designs
for update to authenticated
using (true)
with check (true);

create policy "Admin can delete jersey designs" on public.jersey_designs
for delete to authenticated
using (true);

create index if not exists jersey_designs_created_at_idx on public.jersey_designs(created_at desc);
