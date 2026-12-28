-- Phase 4: scheduling, technician access and visit checklists.
-- Run once in the Supabase SQL Editor. "All of it or none of it".
begin;

-- Lets the app fetch a visit together with its property.
alter table public.visits
  add foreign key (property_id) references public.properties (id);
create index on public.visits (technician_id);
create index on public.visits (property_id);
alter table public.visits add check (char_length(notes) <= 2000);

create table public.visit_checklist_items (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits (id) on delete cascade,
  position integer not null,
  description text not null,
  done boolean not null default false,
  unique (visit_id, position)
);

-- Every new visit gets the standard checklist automatically.
create function private.add_checklist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.visit_checklist_items (visit_id, position, description)
  select new.id, t.position, t.description
  from (values
    (1, 'Check thermostat and controls'),
    (2, 'Inspect or replace air filters'),
    (3, 'Check electrical connections'),
    (4, 'Check pressures'),
    (5, 'Clear drains and clean coils'),
    (6, 'Run the system and confirm it works')
  ) as t (position, description)
  on conflict do nothing;
  return new;
end;
$$;

create trigger add_checklist after insert on public.visits
  for each row execute function private.add_checklist();

-- The same checklist for visits that already exist.
insert into public.visit_checklist_items (visit_id, position, description)
select v.id, t.position, t.description
from public.visits v
cross join (values
  (1, 'Check thermostat and controls'),
  (2, 'Inspect or replace air filters'),
  (3, 'Check electrical connections'),
  (4, 'Check pressures'),
  (5, 'Clear drains and clean coils'),
  (6, 'Run the system and confirm it works')
) as t (position, description);

-- Keeps a visit's fields consistent, whoever changes it.
create function private.tidy_visit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.technician_id is distinct from old.technician_id
     and new.technician_id is not null
     and not exists (select 1 from public.profiles
                     where id = new.technician_id and role = 'technician') then
    raise exception 'Only a technician can be assigned' using errcode = '23514';
  end if;

  -- "planned" means nobody is assigned; "scheduled" means someone is.
  if new.status in ('planned', 'scheduled') then
    new.status := case when new.technician_id is null
                       then 'planned' else 'scheduled' end;
  end if;

  if new.status = 'completed' and old.status <> 'completed'
     and new.technician_id is null then
    raise exception 'Assign a technician first' using errcode = '23514';
  end if;

  new.completed_at := case when new.status = 'completed'
                           then coalesce(new.completed_at, now()) end;
  return new;
end;
$$;

create trigger tidy_visit before update on public.visits
  for each row execute function private.tidy_visit();

alter table public.visit_checklist_items enable row level security;
revoke all on public.visit_checklist_items from anon, authenticated;
grant select on public.visit_checklist_items to authenticated;
grant update (done) on public.visit_checklist_items to authenticated;

-- Admin and office may now change these visit columns directly.
grant update (scheduled_date, technician_id, status, notes)
  on public.visits to authenticated;

-- Staff policies. Technicians have no update policy anywhere, so a direct
-- change by a technician affects nothing.
create policy "staff edit" on public.visits for update to authenticated
  using ((select private.current_user_role()) in ('admin', 'office')
         and status <> 'cancelled')
  with check ((select private.current_user_role()) in ('admin', 'office')
              and status <> 'cancelled');
create policy "staff read" on public.visit_checklist_items
  for select to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'));
create policy "staff tick" on public.visit_checklist_items
  for update to authenticated
  using ((select private.current_user_role()) in ('admin', 'office'))
  with check ((select private.current_user_role()) in ('admin', 'office'));

-- Technician policies: read only, and only what their own visits lead to.
create policy "technician read own" on public.visits for select to authenticated
  using ((select private.current_user_role()) = 'technician'
    and technician_id = (select auth.uid())
    and status <> 'cancelled');

create policy "technician read own" on public.visit_checklist_items
  for select to authenticated
  using ((select private.current_user_role()) = 'technician'
    and exists (select 1 from public.visits v
      where v.id = visit_checklist_items.visit_id
        and v.technician_id = (select auth.uid()) and v.status <> 'cancelled'));

create policy "technician read own" on public.properties
  for select to authenticated
  using ((select private.current_user_role()) = 'technician'
    and exists (select 1 from public.visits v
      where v.property_id = properties.id
        and v.technician_id = (select auth.uid()) and v.status <> 'cancelled'));

create policy "technician read own" on public.equipment
  for select to authenticated
  using ((select private.current_user_role()) = 'technician'
    and exists (select 1 from public.visits v
      where v.property_id = equipment.property_id
        and v.technician_id = (select auth.uid()) and v.status <> 'cancelled'));

create policy "technician read own" on public.customers
  for select to authenticated
  using ((select private.current_user_role()) = 'technician'
    and exists (select 1 from public.properties p
      join public.visits v on v.property_id = p.id
      where p.customer_id = customers.id
        and v.technician_id = (select auth.uid()) and v.status <> 'cancelled'));

-- A technician's only way to change a visit: status and notes, nothing else.
create function public.update_my_visit(
  p_visit_id uuid, p_status public.visit_status, p_notes text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (private.current_user_role() = 'technician') is not true then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if (p_status in ('scheduled', 'completed', 'missed')) is not true then
    raise exception 'Status not allowed' using errcode = '22023';
  end if;

  -- The assignment check is part of the update itself.
  update public.visits
  set status = p_status, notes = nullif(btrim(p_notes), '')
  where id = p_visit_id
    and technician_id = auth.uid()
    and status <> 'cancelled';
  if not found then
    raise exception 'This is not your visit' using errcode = '42501';
  end if;
end;
$$;

-- A technician ticks or unticks one checklist item on their own visit.
create function public.set_checklist_item(p_item_id uuid, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (private.current_user_role() = 'technician') is not true then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  -- Lock the visit, so it cannot be reassigned while we tick.
  perform 1 from public.visits v
  join public.visit_checklist_items i on i.visit_id = v.id
  where i.id = p_item_id
    and v.technician_id = auth.uid()
    and v.status <> 'cancelled'
  for update of v;
  if not found then
    raise exception 'This is not your visit' using errcode = '42501';
  end if;

  update public.visit_checklist_items set done = p_done where id = p_item_id;
end;
$$;

revoke all on function public.update_my_visit(uuid, public.visit_status, text)
  from public, anon, authenticated;
revoke all on function public.set_checklist_item(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.update_my_visit(uuid, public.visit_status, text)
  to authenticated;
grant execute on function public.set_checklist_item(uuid, boolean)
  to authenticated;

commit;
