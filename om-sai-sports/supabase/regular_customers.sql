-- Regular customer portal + papa PWA app.
-- Run in Supabase SQL Editor after supabase/admin_users.sql (defines public.is_admin()).

create extension if not exists pgcrypto;

create table if not exists public.regular_customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text default '',
  portal_token text not null unique,
  pin_hash text not null,
  pin_failed_attempts integer not null default 0,
  pin_locked_until timestamptz,
  is_active boolean not null default true,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regular_customer_jerseys (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.regular_customers(id) on delete cascade,
  name text not null,
  image_url text not null default '',
  model text default 'collar' check (model in ('collar', 'round')),
  notes text default '',
  has_player_names boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Existing databases: add the flag without touching saved jerseys (defaults to names on back).
alter table public.regular_customer_jerseys
  add column if not exists has_player_names boolean not null default true;

create table if not exists public.regular_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.regular_customers(id) on delete cascade,
  jersey_id uuid not null references public.regular_customer_jerseys(id) on delete restrict,
  status text not null default 'new' check (status in ('new', 'seen', 'in_progress', 'completed', 'cancelled')),
  half_sleeve_count integer not null default 0 check (half_sleeve_count >= 0),
  full_sleeve_count integer not null default 0 check (full_sleeve_count >= 0),
  total_pieces integer not null default 0 check (total_pieces >= 0),
  roster_text text not null default '',
  customer_note text default '',
  admin_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.regular_order_players (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.regular_orders(id) on delete cascade,
  player_name text not null default '',
  jersey_number text not null default '',
  size text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_balances (
  customer_id uuid primary key references public.regular_customers(id) on delete cascade,
  amount numeric(12,2) not null default 0,
  note text default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

create index if not exists regular_customers_token_idx on public.regular_customers(portal_token);
create index if not exists regular_customer_jerseys_customer_idx on public.regular_customer_jerseys(customer_id, sort_order, created_at);
create index if not exists regular_orders_customer_idx on public.regular_orders(customer_id, created_at desc);
create index if not exists regular_orders_status_idx on public.regular_orders(status, created_at desc);
create index if not exists regular_order_players_order_idx on public.regular_order_players(order_id, sort_order);

alter table public.regular_customers enable row level security;
alter table public.regular_customer_jerseys enable row level security;
alter table public.regular_orders enable row level security;
alter table public.regular_order_players enable row level security;
alter table public.customer_balances enable row level security;
alter table public.admin_push_subscriptions enable row level security;

-- Admin (allowlisted Supabase Auth user) can manage everything.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.regular_customers to authenticated;
grant select, insert, update, delete on public.regular_customer_jerseys to authenticated;
grant select, insert, update, delete on public.regular_orders to authenticated;
grant select, insert, update, delete on public.regular_order_players to authenticated;
grant select, insert, update, delete on public.customer_balances to authenticated;
grant select, insert, update, delete on public.admin_push_subscriptions to authenticated;

-- Server API routes use the secret key (role: service_role) and bypass RLS.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.regular_customers to service_role;
grant select, insert, update, delete on public.regular_customer_jerseys to service_role;
grant select, insert, update, delete on public.regular_orders to service_role;
grant select, insert, update, delete on public.regular_order_players to service_role;
grant select, insert, update, delete on public.customer_balances to service_role;
grant select, insert, update, delete on public.admin_push_subscriptions to service_role;

drop policy if exists "Admin read regular_customers" on public.regular_customers;
create policy "Admin read regular_customers" on public.regular_customers for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert regular_customers" on public.regular_customers;
create policy "Admin insert regular_customers" on public.regular_customers for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update regular_customers" on public.regular_customers;
create policy "Admin update regular_customers" on public.regular_customers for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete regular_customers" on public.regular_customers;
create policy "Admin delete regular_customers" on public.regular_customers for delete to authenticated using (public.is_admin());

drop policy if exists "Admin read regular_customer_jerseys" on public.regular_customer_jerseys;
create policy "Admin read regular_customer_jerseys" on public.regular_customer_jerseys for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert regular_customer_jerseys" on public.regular_customer_jerseys;
create policy "Admin insert regular_customer_jerseys" on public.regular_customer_jerseys for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update regular_customer_jerseys" on public.regular_customer_jerseys;
create policy "Admin update regular_customer_jerseys" on public.regular_customer_jerseys for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete regular_customer_jerseys" on public.regular_customer_jerseys;
create policy "Admin delete regular_customer_jerseys" on public.regular_customer_jerseys for delete to authenticated using (public.is_admin());

drop policy if exists "Admin read regular_orders" on public.regular_orders;
create policy "Admin read regular_orders" on public.regular_orders for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert regular_orders" on public.regular_orders;
create policy "Admin insert regular_orders" on public.regular_orders for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update regular_orders" on public.regular_orders;
create policy "Admin update regular_orders" on public.regular_orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete regular_orders" on public.regular_orders;
create policy "Admin delete regular_orders" on public.regular_orders for delete to authenticated using (public.is_admin());

drop policy if exists "Admin read regular_order_players" on public.regular_order_players;
create policy "Admin read regular_order_players" on public.regular_order_players for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert regular_order_players" on public.regular_order_players;
create policy "Admin insert regular_order_players" on public.regular_order_players for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update regular_order_players" on public.regular_order_players;
create policy "Admin update regular_order_players" on public.regular_order_players for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete regular_order_players" on public.regular_order_players;
create policy "Admin delete regular_order_players" on public.regular_order_players for delete to authenticated using (public.is_admin());

drop policy if exists "Admin read customer_balances" on public.customer_balances;
create policy "Admin read customer_balances" on public.customer_balances for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert customer_balances" on public.customer_balances;
create policy "Admin insert customer_balances" on public.customer_balances for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update customer_balances" on public.customer_balances;
create policy "Admin update customer_balances" on public.customer_balances for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete customer_balances" on public.customer_balances;
create policy "Admin delete customer_balances" on public.customer_balances for delete to authenticated using (public.is_admin());

drop policy if exists "Admin read admin_push_subscriptions" on public.admin_push_subscriptions;
create policy "Admin read admin_push_subscriptions" on public.admin_push_subscriptions for select to authenticated using (public.is_admin());
drop policy if exists "Admin insert admin_push_subscriptions" on public.admin_push_subscriptions;
create policy "Admin insert admin_push_subscriptions" on public.admin_push_subscriptions for insert to authenticated with check (public.is_admin());
drop policy if exists "Admin update admin_push_subscriptions" on public.admin_push_subscriptions;
create policy "Admin update admin_push_subscriptions" on public.admin_push_subscriptions for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete admin_push_subscriptions" on public.admin_push_subscriptions;
create policy "Admin delete admin_push_subscriptions" on public.admin_push_subscriptions for delete to authenticated using (public.is_admin());

-- Force PostgREST to pick up the new tables immediately.
notify pgrst, 'reload schema';

-- IMPORTANT:
-- No anon/public policies are created. Customer portal uses server routes with service-role key.
