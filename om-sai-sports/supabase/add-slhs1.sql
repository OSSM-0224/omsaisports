-- Add the SLHS round-neck jersey to the live archive.
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to run more than once: it upserts on design_id.

insert into public.jersey_designs (
  design_id,
  title,
  category,
  tag,
  thumb_url,
  image_url,
  accent,
  sleeve_color,
  collar_color,
  placket_color,
  silhouette,
  made_for,
  season_year,
  jersey_number,
  colors,
  specs,
  is_new
)
values (
  'slhs1',
  'SLHS Round Neck Edition',
  'school',
  'School Jersey',
  '/thumbnails/slhs1.webp',
  '/designs/slhs1.webp',
  '#5a0216',
  '#f2e8d5',
  '#f2e8d5',
  '',
  'athletic',
  'SLHS',
  '2026',
  '01',
  array['#5a0216', '#f2e8d5'],
  -- The live table has no model_key column, so the round-neck model is stored
  -- as the __model:round spec token (the admin panel uses the same convention).
  array['Round neck', 'Sublimation print', 'Team identity', '__model:round'],
  true
)
on conflict (design_id) do update set
  title = excluded.title,
  category = excluded.category,
  tag = excluded.tag,
  thumb_url = excluded.thumb_url,
  image_url = excluded.image_url,
  accent = excluded.accent,
  sleeve_color = excluded.sleeve_color,
  collar_color = excluded.collar_color,
  placket_color = excluded.placket_color,
  silhouette = excluded.silhouette,
  made_for = excluded.made_for,
  season_year = excluded.season_year,
  jersey_number = excluded.jersey_number,
  colors = excluded.colors,
  specs = excluded.specs,
  is_new = excluded.is_new;

-- Verify the row.
select design_id, title, category, made_for, specs
from public.jersey_designs
where design_id = 'slhs1';
