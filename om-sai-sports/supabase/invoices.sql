-- Invoice desk: saved invoices, atomic invoice numbering and the rate book.
-- Run this once in the Supabase SQL Editor before opening /admin/invoices.
-- Only server routes using the service-role key can read or write these tables.

create extension if not exists pgcrypto;

create table if not exists public.invoice_settings (
  id integer primary key check (id = 1),
  last_number integer not null default 221,
  rate_book jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  date text not null,
  buyer_name text not null,
  buyer_address text not null default '',
  items jsonb not null default '[]'::jsonb,
  transport jsonb not null default '{}'::jsonb,
  total numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Transportation charge ({ "enabled": bool, "amount": number }) for older installs.
alter table public.invoices
  add column if not exists transport jsonb not null default '{}'::jsonb;

create index if not exists invoices_created_at_idx on public.invoices (created_at desc);

alter table public.invoices enable row level security;
alter table public.invoice_settings enable row level security;

revoke all on public.invoices from anon, authenticated;
revoke all on public.invoice_settings from anon, authenticated;

grant select, insert, update, delete on public.invoices to service_role;
grant select, insert, update on public.invoice_settings to service_role;

-- Seed the settings row with the known legacy rates and last invoice number.
insert into public.invoice_settings (id, last_number, rate_book)
values (1, 221, '{"pant": 600, "cricket-kit": 1000}'::jsonb)
on conflict (id) do nothing;

-- Carry over the old reference invoice (0221) so the history starts with it.
insert into public.invoices (id, number, date, buyer_name, buyer_address, items, total, created_at, updated_at)
values (
  '00000000-0000-4000-8000-000000000221',
  '0221',
  '11-12-2026',
  'Vishwajyot High School',
  'Kharghar',
  '[{"id":"reference-item-1","productId":"cricket-kit","description":"Cricket Kits T-shirt With Pants","hsn":"","qty":29,"rate":1000,"per":"1"},{"id":"reference-item-2","productId":"pant","description":"Pant","hsn":"","qty":1,"rate":600,"per":"1"}]'::jsonb,
  29600.00,
  '2026-12-11T00:00:00Z',
  '2026-12-11T00:00:00Z'
)
on conflict (number) do nothing;

-- If invoices already exist with a higher number, continue after the highest.
update public.invoice_settings s
set last_number = greatest(
  s.last_number,
  coalesce(
    (
      select max(nullif(regexp_replace(number, '\D', '', 'g'), '')::integer)
      from public.invoices
    ),
    221
  )
)
where s.id = 1;

-- Allocate the next number, save the invoice and merge the rate book in one transaction.
-- This prevents duplicate invoice numbers when two tabs save at the same time.
create or replace function public.create_invoice(
  p_date text,
  p_buyer_name text,
  p_buyer_address text,
  p_items jsonb,
  p_total numeric,
  p_rates jsonb default '{}'::jsonb,
  p_transport jsonb default '{}'::jsonb
) returns public.invoices
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number integer;
  v_row public.invoices;
begin
  insert into public.invoice_settings (id, last_number, rate_book)
  values (1, 221, '{}'::jsonb)
  on conflict (id) do nothing;

  update public.invoice_settings
     set last_number = last_number + 1,
         rate_book = rate_book || coalesce(p_rates, '{}'::jsonb),
         updated_at = now()
   where id = 1
  returning last_number into v_number;

  insert into public.invoices (number, date, buyer_name, buyer_address, items, total, transport)
  values (
    lpad(v_number::text, greatest(4, length(v_number::text)), '0'),
    p_date,
    p_buyer_name,
    coalesce(p_buyer_address, ''),
    coalesce(p_items, '[]'::jsonb),
    round(coalesce(p_total, 0), 2),
    coalesce(p_transport, '{}'::jsonb)
  )
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.merge_invoice_rates(p_rates jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book jsonb;
begin
  insert into public.invoice_settings (id, last_number, rate_book)
  values (1, 221, '{}'::jsonb)
  on conflict (id) do nothing;

  update public.invoice_settings
     set rate_book = rate_book || coalesce(p_rates, '{}'::jsonb),
         updated_at = now()
   where id = 1
  returning rate_book into v_book;

  return coalesce(v_book, '{}'::jsonb);
end;
$$;

revoke all on function public.create_invoice(text, text, text, jsonb, numeric, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.merge_invoice_rates(jsonb) from public, anon, authenticated;
grant execute on function public.create_invoice(text, text, text, jsonb, numeric, jsonb, jsonb) to service_role;
grant execute on function public.merge_invoice_rates(jsonb) to service_role;

-- Force PostgREST to pick up the new tables and functions immediately.
notify pgrst, 'reload schema';
