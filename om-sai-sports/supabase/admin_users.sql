-- Admin allowlist and email-scoped RLS policies.
-- Run once in Supabase Dashboard > SQL Editor. Safe to run again.
-- Login is email + password via Supabase Auth; phone is stored for reference only.

create table if not exists public.admin_users (
  email text primary key,
  phone text not null default '',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
-- Only the SQL editor and server (service_role) can read or change the allowlist.
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to service_role;

-- security definer avoids recursive RLS checks when admin policies call is_admin().
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- The two authorized admin accounts. Add more rows (and matching Supabase Auth users)
-- to grant additional admins access.
insert into public.admin_users (email, phone) values
  ('omsaisports1975@gmail.com', '9920200218'),
  ('yashmhatre1975@gmail.com', '9920200218')
on conflict (email) do update set phone = excluded.phone;

-- Tighten every admin policy to the allowlist. Public read policies stay untouched.
do $$
declare
  rec record;
begin
  for rec in
    select * from (values
      ('designs', 'designs', true),
      ('site_settings', 'site settings', false),
      ('jersey_designs', 'jersey designs', true),
      ('regular_customers', 'regular_customers', true),
      ('regular_customer_jerseys', 'regular_customer_jerseys', true),
      ('regular_orders', 'regular_orders', true),
      ('regular_order_players', 'regular_order_players', true),
      ('customer_balances', 'customer_balances', true),
      ('admin_push_subscriptions', 'admin_push_subscriptions', true)
    ) as v(tbl, label, allow_delete)
  loop
    if to_regclass('public.' || rec.tbl) is null then
      continue;
    end if;

    -- Remove the old allow-all admin policies from earlier setup scripts.
    execute format('drop policy if exists %I on public.%I', 'Admin read ' || rec.tbl, rec.tbl);
    execute format('drop policy if exists %I on public.%I', 'Admin insert ' || rec.tbl, rec.tbl);
    execute format('drop policy if exists %I on public.%I', 'Admin update ' || rec.tbl, rec.tbl);
    execute format('drop policy if exists %I on public.%I', 'Admin delete ' || rec.tbl, rec.tbl);
    execute format('drop policy if exists %I on public.%I', 'Admin can insert ' || rec.label, rec.tbl);
    execute format('drop policy if exists %I on public.%I', 'Admin can update ' || rec.label, rec.tbl);
    execute format('drop policy if exists %I on public.%I', 'Admin can delete ' || rec.label, rec.tbl);

    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_admin())',
      'Admin read ' || rec.tbl, rec.tbl
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.is_admin())',
      'Admin insert ' || rec.tbl, rec.tbl
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      'Admin update ' || rec.tbl, rec.tbl
    );
    if rec.allow_delete then
      execute format(
        'create policy %I on public.%I for delete to authenticated using (public.is_admin())',
        'Admin delete ' || rec.tbl, rec.tbl
      );
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

-- Verify: should list both admins.
select email, phone from public.admin_users order by email;
