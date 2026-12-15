-- Run once in the Supabase SQL Editor.
-- Adds the JSONB column that powers the /admin/hero-text widgets.
-- Existing site_settings rows keep working: empty objects fall back to defaults.
alter table public.site_settings
  add column if not exists hero_mobile_text jsonb not null default '{}'::jsonb;

-- The policies created in schema.sql already cover this column:
--   "Public can read site settings"  (SELECT)
--   "Admin can update site settings" (UPDATE, email-scoped)
-- No new policy is needed.
