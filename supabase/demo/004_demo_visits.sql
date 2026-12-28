-- A second invented technician, plus some upcoming visits for both.
-- Create technician2@example.com under Authentication > Users first.
begin;

do $$
begin
  if not exists (select 1 from auth.users
                 where email = 'technician2@example.com') then
    raise exception 'Create technician2@example.com first, then run this again';
  end if;
end $$;

insert into public.profiles (id, full_name, role)
select id, 'Sam Spanner', 'technician' from auth.users
where email = 'technician2@example.com'
on conflict (id) do update set full_name = excluded.full_name, role = excluded.role;

-- Contracts 1 to 3 are ending soon. Bring their last visits into the coming
-- days and share them between the two technicians.
with upcoming as (
  select v.id, row_number() over (
           order by v.contract_id, v.property_id) as n
  from public.visits v
  join public.contracts c on c.id = v.contract_id
  where c.id in ('d0000000-0000-4000-8000-000000000001',
                 'd0000000-0000-4000-8000-000000000002',
                 'd0000000-0000-4000-8000-000000000003')
    and c.status = 'active'
    and v.visit_number = c.visits_per_year   -- the last visit of the year
),
already as (
  -- Skip everything if this was done before.
  select 1 from public.visits v join auth.users u on u.id = v.technician_id
  where u.email = 'technician2@example.com'
)
update public.visits v
set scheduled_date = current_date + (upcoming.n::int - 1),
    status = 'scheduled',
    technician_id = (select id from auth.users where email =
      case when upcoming.n % 2 = 1 then 'technician@example.com'
           else 'technician2@example.com' end)
from upcoming
where v.id = upcoming.id and not exists (select 1 from already);

-- Finished visits have a finished checklist.
update public.visit_checklist_items i set done = true
from public.visits v
where v.id = i.visit_id and v.status = 'completed'
  and v.contract_id::text like 'd0000000-%';

commit;

-- You should see two rows, each with at least 2 upcoming visits.
select p.full_name, count(*) as upcoming
from public.visits v join public.profiles p on p.id = v.technician_id
where v.status = 'scheduled'
group by p.full_name order by p.full_name;
