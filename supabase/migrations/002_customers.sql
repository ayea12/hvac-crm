-- Phase 2: customers, their properties, and the equipment at each property.
-- Run once in the Supabase SQL Editor. "All of it or none of it".
begin;

create type public.customer_type as enum ('home', 'business');

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  type public.customer_type not null,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete restrict,
  label text not null check (btrim(label) <> ''),
  address text not null check (btrim(address) <> ''),
  created_at timestamptz not null default now()
);

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete restrict,
  type text not null check (btrim(type) <> ''),
  brand text,
  model text,
  serial_number text,
  created_at timestamptz not null default now()
);

-- Make "all properties of a customer" style lookups fast.
create index on public.properties (customer_id);
create index on public.equipment (property_id);

alter table public.customers enable row level security;
alter table public.properties enable row level security;
alter table public.equipment enable row level security;

-- GRANTs: which actions a logged-in user may attempt. Logged-out gets nothing.
revoke all on public.customers, public.properties, public.equipment
  from anon, authenticated;
grant select, insert, delete
  on public.customers, public.properties, public.equipment to authenticated;
-- Updates are limited to these columns. For example, a property cannot be
-- moved to a different customer.
grant update (name, type, email, phone, notes) on public.customers to authenticated;
grant update (label, address) on public.properties to authenticated;
grant update (type, brand, model, serial_number) on public.equipment to authenticated;

-- Policies: which rows. Admin and office may view, add and edit; only admin
-- may delete. No policy mentions technicians, so they get no rows.

create policy "staff read" on public.customers for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff add" on public.customers for insert to authenticated
  with check ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff edit" on public.customers for update to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'))
  with check ((select private.current_user_role()) in ('admin', 'office'));
create policy "admin delete" on public.customers for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

create policy "staff read" on public.properties for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff add" on public.properties for insert to authenticated
  with check ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff edit" on public.properties for update to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'))
  with check ((select private.current_user_role()) in ('admin', 'office'));
create policy "admin delete" on public.properties for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

create policy "staff read" on public.equipment for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff add" on public.equipment for insert to authenticated
  with check ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff edit" on public.equipment for update to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'))
  with check ((select private.current_user_role()) in ('admin', 'office'));
create policy "admin delete" on public.equipment for delete to authenticated
  using ((select private.current_user_role()) = 'admin');

commit;
