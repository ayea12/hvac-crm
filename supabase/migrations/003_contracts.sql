-- Phase 3: contracts, the properties they cover, and visits.
-- Run once in the Supabase SQL Editor. "All of it or none of it".
begin;

create type public.contract_status as enum ('draft', 'active', 'cancelled');
create type public.visit_status as enum
  ('planned', 'scheduled', 'completed', 'missed', 'cancelled');

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete restrict,
  start_date date not null,
  -- Always 12 months. The database works it out, so it cannot be wrong.
  end_date date not null generated always as
    ((start_date + interval '1 year' - interval '1 day')::date) stored,
  visits_per_year integer not null check (visits_per_year between 1 and 12),
  price numeric(10, 2) not null check (price >= 0),
  status public.contract_status not null default 'draft',
  created_at timestamptz not null default now(),
  unique (id, customer_id)
);

-- Needed so the next table can check "this property belongs to this customer".
alter table public.properties add unique (id, customer_id);

create table public.contract_properties (
  contract_id uuid not null,
  property_id uuid not null,
  customer_id uuid not null,
  primary key (contract_id, property_id),
  foreign key (contract_id, customer_id)
    references public.contracts (id, customer_id) on delete cascade,
  foreign key (property_id, customer_id)
    references public.properties (id, customer_id) on delete restrict
);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null,
  property_id uuid not null,
  visit_number integer not null,
  scheduled_date date not null,
  status public.visit_status not null default 'planned',
  technician_id uuid references public.profiles (id) on delete set null,
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (contract_id, property_id)
    references public.contract_properties (contract_id, property_id)
    on delete cascade,
  -- A second safety net against duplicates: visit 1 can only exist once.
  unique (contract_id, property_id, visit_number)
);

create index on public.contracts (customer_id);
create index on public.contract_properties (property_id);

alter table public.contracts enable row level security;
alter table public.contract_properties enable row level security;
alter table public.visits enable row level security;

-- GRANTs. Note what is missing: nobody can set "status" or write visits
-- directly. Only the two functions below can do that.
revoke all on public.contracts, public.contract_properties, public.visits
  from anon, authenticated;
grant select, delete on public.contracts to authenticated;
grant insert (customer_id, start_date, visits_per_year, price)
  on public.contracts to authenticated;
grant update (start_date, visits_per_year, price)
  on public.contracts to authenticated;
grant select, insert, delete on public.contract_properties to authenticated;
grant select on public.visits to authenticated;

-- Policies. Technicians are not named, so they get no rows.
create policy "staff read" on public.contracts for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff add" on public.contracts for insert to authenticated
  with check ((select private.current_user_role()) in ('admin', 'office'));
-- Only drafts can be edited, because visits are built from these values.
create policy "staff edit drafts" on public.contracts for update to authenticated
  using ((select private.current_user_role()) in ('admin', 'office')
         and status = 'draft')
  with check ((select private.current_user_role()) in ('admin', 'office')
              and status = 'draft');
-- Admin may delete mistakes: drafts, or cancelled contracts with no work done.
create policy "admin delete mistakes" on public.contracts for delete to authenticated
  using (
    (select private.current_user_role()) = 'admin'
    and (status = 'draft' or (status = 'cancelled' and not exists (
      select 1 from public.visits v
      where v.contract_id = contracts.id and v.status = 'completed')))
  );

create policy "staff read" on public.contract_properties for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff add to drafts" on public.contract_properties
  for insert to authenticated
  with check ((select private.current_user_role()) in ('admin', 'office')
    and exists (select 1 from public.contracts c
                where c.id = contract_id and c.status = 'draft'));
create policy "staff remove from drafts" on public.contract_properties
  for delete to authenticated
  using ((select private.current_user_role()) in ('admin', 'office')
    and exists (select 1 from public.contracts c
                where c.id = contract_id and c.status = 'draft'));

create policy "staff read" on public.visits for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));

-- Activate a draft and create its visits, all in one step.
create function public.activate_contract(p_contract_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract public.contracts;
  v_count integer;
begin
  -- 1. Who is asking? "is not true" also refuses someone with no role.
  if (private.current_user_role() in ('admin', 'office')) is not true then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  -- 2. "for update" locks this contract. A second click has to wait here.
  select * into v_contract from public.contracts
  where id = p_contract_id for update;
  if not found then
    raise exception 'Contract not found' using errcode = 'P0002';
  end if;

  -- 3. After waiting, the second click sees "active" and stops.
  if v_contract.status <> 'draft' then
    raise exception 'Only a draft contract can be activated' using errcode = '55000';
  end if;

  -- 4. One visit per property, per visit number, spread over the year.
  insert into public.visits (contract_id, property_id, visit_number, scheduled_date)
  select cp.contract_id, cp.property_id, n,
         (v_contract.start_date + make_interval(
            months => (n - 1) * 12 / v_contract.visits_per_year))::date
  from public.contract_properties cp
  cross join generate_series(1, v_contract.visits_per_year) as n
  where cp.contract_id = p_contract_id;

  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'Add at least one property first' using errcode = '22023';
  end if;

  update public.contracts set status = 'active' where id = p_contract_id;
  return v_count;
end;
$$;

-- Cancel an active contract and its visits that have not happened yet.
create function public.cancel_contract(p_contract_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (private.current_user_role() in ('admin', 'office')) is not true then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  update public.contracts set status = 'cancelled'
  where id = p_contract_id and status = 'active';
  if not found then
    raise exception 'Only an active contract can be cancelled' using errcode = '55000';
  end if;

  update public.visits set status = 'cancelled'
  where contract_id = p_contract_id and status in ('planned', 'scheduled');
end;
$$;

-- Functions are open to everyone by default, so close them first.
revoke all on function public.activate_contract(uuid) from public, anon, authenticated;
revoke all on function public.cancel_contract(uuid) from public, anon, authenticated;
grant execute on function public.activate_contract(uuid) to authenticated;
grant execute on function public.cancel_contract(uuid) to authenticated;

commit;
