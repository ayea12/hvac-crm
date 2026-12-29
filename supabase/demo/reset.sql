-- RESET the demo data. Run reset_preview.sql first.
--
-- It only touches the 8 invented customers (IDs c0000000-...-001 to 008) and
-- what belongs to them. Logins, staff profiles, tables, access rules and any
-- other customer are left alone.
--
-- All or nothing: everything between "do $reset$" and "$reset$;" is ONE
-- statement. If any line fails, the database undoes all of it.
do $reset$
declare
  v_admin uuid;
  v_tech1 uuid;
  v_tech2 uuid;
  v_demo uuid[];
begin
  -- 1. Stop before changing anything if a demo login is missing.
  select u.id into v_admin from auth.users u join public.profiles p on p.id = u.id
    where u.email = 'admin@example.com' and p.role = 'admin';
  select u.id into v_tech1 from auth.users u join public.profiles p on p.id = u.id
    where u.email = 'technician@example.com' and p.role = 'technician';
  select u.id into v_tech2 from auth.users u join public.profiles p on p.id = u.id
    where u.email = 'technician2@example.com' and p.role = 'technician';
  if v_admin is null or v_tech1 is null or v_tech2 is null then
    raise exception 'A demo login or its profile is missing. Nothing was changed.';
  end if;

  select array_agg(('c0000000-0000-4000-8000-00000000000' || n)::uuid)
    into v_demo from generate_series(1, 8) as n;

  -- 2. Delete. Contracts take their visits and checklists with them.
  delete from public.contracts where customer_id = any (v_demo);

  delete from public.equipment e using public.properties p
  where p.id = e.property_id and p.customer_id = any (v_demo)
    and e.id not in (select ('e0000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
                     from generate_series(1, 16) as n);

  delete from public.properties
  where customer_id = any (v_demo)
    and id not in (select ('a0000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
                   from generate_series(1, 15) as n);

  -- 3. Add the original records, or put them back if they were edited.
  insert into public.customers (id, name, type, email, phone, notes)
  select ('c0000000-0000-4000-8000-00000000000' || d.n)::uuid,
         d.name, d.type::public.customer_type, d.email, d.phone, null
  from (values
    (1, 'Jordan Rivera',          'home',     'jordan.rivera@example.com', '555-0101'),
    (2, 'Priya Nair',             'home',     'priya.nair@example.com',    '555-0102'),
    (3, 'Maple Street Bakery',    'business', 'hello@maplebakery.example', '555-0103'),
    (4, 'Northside Dental',       'business', 'office@northside.example',  '555-0104'),
    (5, 'Harbor Fitness',         'business', 'manager@harborfit.example', '555-0105'),
    (6, 'Cedar Court Apartments', 'business', 'manager@cedarcourt.example','555-0106'),
    (7, 'Lakeside Primary School','business', 'office@lakeside.example',   '555-0107'),
    (8, 'Copper Kettle Cafe',     'business', 'hello@copperkettle.example','555-0108')
  ) as d (n, name, type, email, phone)
  on conflict (id) do update set name = excluded.name, type = excluded.type,
    email = excluded.email, phone = excluded.phone, notes = null;

  insert into public.properties (id, customer_id, label, address)
  select ('a0000000-0000-4000-8000-' || lpad(d.n::text, 12, '0'))::uuid,
         ('c0000000-0000-4000-8000-00000000000' || d.customer)::uuid,
         d.label, d.address || ', Springfield, IL'
  from (values
    (1,  1, 'Home',        '14 Sample Lane'),
    (2,  2, 'Home',        '22 Example Court'),
    (3,  3, 'Main shop',   '101 Demo Avenue'),
    (4,  3, 'Second shop', '7 Placeholder Road'),
    (5,  4, 'Clinic',      '330 Fiction Boulevard'),
    (6,  5, 'Gym',         '58 Mockingbird Way'),
    (7,  6, 'Building A',  '1 Cedar Court'),
    (8,  6, 'Building B',  '2 Cedar Court'),
    (9,  6, 'Building C',  '3 Cedar Court'),
    (10, 6, 'Building D',  '4 Cedar Court'),
    (11, 7, 'Main hall',   '40 Lesson Street'),
    (12, 7, 'Classrooms',  '42 Lesson Street'),
    (13, 7, 'Gym block',   '44 Lesson Street'),
    (14, 8, 'Cafe',        '15 Teapot Row'),
    (15, 8, 'Bakehouse',   '17 Teapot Row')
  ) as d (n, customer, label, address)
  on conflict (id) do update set label = excluded.label, address = excluded.address;

  insert into public.equipment (id, property_id, type, brand, model, serial_number)
  select ('e0000000-0000-4000-8000-' || lpad(d.n::text, 12, '0'))::uuid,
         ('a0000000-0000-4000-8000-' || lpad(d.property::text, 12, '0'))::uuid,
         d.type, d.brand, d.model, 'DEMO-' || lpad(d.n::text, 4, '0')
  from (values
    (1,  1,  'Furnace',         'Northwind',    'NW-80'),
    (2,  1,  'Air conditioner', 'Northwind',    'AC-24'),
    (3,  2,  'Heat pump',       'Polaris Demo', 'HP-3'),
    (4,  3,  'Rooftop unit',    'Skyline',      'RT-5'),
    (5,  4,  'Boiler',          'Skyline',      'B-100'),
    (6,  5,  'Air handler',     'Northwind',    'AH-9'),
    (7,  6,  'Rooftop unit',    'Skyline',      'RT-10'),
    (8,  7,  'Boiler',          'Skyline',      'B-200'),
    (9,  8,  'Boiler',          'Skyline',      'B-200'),
    (10, 9,  'Heat pump',       'Polaris Demo', 'HP-5'),
    (11, 10, 'Heat pump',       'Polaris Demo', 'HP-5'),
    (12, 11, 'Air handler',     'Northwind',    'AH-12'),
    (13, 12, 'Furnace',         'Northwind',    'NW-90'),
    (14, 13, 'Rooftop unit',    'Skyline',      'RT-15'),
    (15, 14, 'Air conditioner', 'Northwind',    'AC-36'),
    (16, 15, 'Furnace',         'Northwind',    'NW-60')
  ) as d (n, property, type, brand, model)
  on conflict (id) do update set type = excluded.type, brand = excluded.brand,
    model = excluded.model, serial_number = excluded.serial_number;

  -- 4. Contracts. "ends_in" = days from today until the contract ends.
  insert into public.contracts (id, customer_id, start_date, visits_per_year, price)
  select ('d0000000-0000-4000-8000-00000000000' || d.n)::uuid,
         ('c0000000-0000-4000-8000-00000000000' || d.customer)::uuid,
         (current_date + d.ends_in + 1 - interval '1 year')::date, d.visits, d.price
  from (values
    (1, 1,   5,  2,  240),
    (2, 2,  25,  2,  260),
    (3, 3,  55,  4, 1200),
    (4, 4, 300,  4,  900),
    (5, 5, -10,  2,  800),   -- already ended
    (6, 1, 364,  2,  250),   -- stays a draft
    (7, 6, 200, 12, 4800),
    (8, 7, 150, 12, 3600),
    (9, 8, 250, 12, 1500)
  ) as d (n, customer, ends_in, visits, price);

  insert into public.contract_properties (contract_id, property_id, customer_id)
  select c.id, p.id, c.customer_id
  from public.contracts c
  join public.properties p on p.customer_id = c.customer_id
  where c.customer_id = any (v_demo);

  -- activate_contract checks who is calling: run it as the demo admin.
  perform set_config('request.jwt.claims',
                     json_build_object('sub', v_admin)::text, true);
  perform public.activate_contract(id) from public.contracts
  where customer_id = any (v_demo)
    and id <> 'd0000000-0000-4000-8000-000000000006';
  perform set_config('request.jwt.claims', '', true);

  -- 5. Monthly visits: give each building its own day, so weeks look busy
  --    but uneven. (Never past the end of the contract.)
  update public.visits v
  set scheduled_date = least(
        v.scheduled_date + ((right(v.property_id::text, 2)::int - 7) * 3), c.end_date)
  from public.contracts c
  where c.id = v.contract_id and c.customer_id = any (v_demo)
    and c.visits_per_year = 12;

  -- 6. The last visit of the three contracts ending soon: the next few days,
  --    shared between the two technicians.
  with soon as (
    select v.id, row_number() over (order by v.contract_id, v.property_id) as n
    from public.visits v
    join public.contracts c on c.id = v.contract_id
    where c.id in ('d0000000-0000-4000-8000-000000000001',
                   'd0000000-0000-4000-8000-000000000002',
                   'd0000000-0000-4000-8000-000000000003')
      and v.visit_number = c.visits_per_year
  )
  update public.visits v
  set scheduled_date = current_date + (soon.n::int - 1), technician_id = v_tech1
  from soon where v.id = soon.id;

  -- Every second one of those goes to the second technician.
  update public.visits set technician_id = v_tech2
  where contract_id in ('d0000000-0000-4000-8000-000000000002')
     or (contract_id = 'd0000000-0000-4000-8000-000000000003'
         and property_id = 'a0000000-0000-4000-8000-000000000004'
         and scheduled_date >= current_date);

  -- 7. Statuses. "nth" counts back from the most recent past visit.
  with past as (
    select v.id,
           row_number() over (order by v.scheduled_date desc, v.id) as nth
    from public.visits v
    join public.contracts c on c.id = v.contract_id
    where c.customer_id = any (v_demo) and v.scheduled_date < current_date
  )
  update public.visits v
  set technician_id = case when past.nth % 2 = 0 then v_tech2 else v_tech1 end,
      status = case
        when past.nth in (2, 5) then 'scheduled'   -- past and not done: overdue
        when past.nth in (4, 9) then 'missed'
        else 'completed' end::public.visit_status,
      completed_at = case when past.nth in (2, 4, 5, 9) then null
                          else v.scheduled_date end
  from past where v.id = past.id;

  -- Visits in the next 3 weeks have a technician; later ones are unassigned.
  with coming as (
    select v.id, row_number() over (order by v.scheduled_date, v.id) as nth
    from public.visits v
    join public.contracts c on c.id = v.contract_id
    where c.customer_id = any (v_demo) and v.technician_id is null
      and v.scheduled_date between current_date and current_date + 20
  )
  update public.visits v
  set technician_id = case when coming.nth % 2 = 0 then v_tech2 else v_tech1 end
  from coming where v.id = coming.id;

  -- 8. Finished visits have a finished checklist.
  update public.visit_checklist_items i set done = true
  from public.visits v
  join public.contracts c on c.id = v.contract_id
  where v.id = i.visit_id and v.status = 'completed'
    and c.customer_id = any (v_demo);
end
$reset$;

-- A summary: the demo visits by status. "planned" shows as Unassigned in the
-- app; a "scheduled" visit with a past date shows as Overdue.
select v.status as visit_status, count(*) as visits,
       min(v.scheduled_date) as first_date, max(v.scheduled_date) as last_date
from public.visits v
join public.contracts c on c.id = v.contract_id
where c.customer_id::text like 'c0000000-%'
group by v.status order by v.status;
