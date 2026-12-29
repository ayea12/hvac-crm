-- PREVIEW of reset.sql. This only reads; it changes nothing.
-- It lists what reset.sql will delete or put back, and what it will leave.
with demo_customers as (
  -- The 8 invented customers. 006 to 008 are added by the reset.
  select ('c0000000-0000-4000-8000-00000000000' || n)::uuid as id
  from generate_series(1, 8) as n
),
original_customers (n, name, type, email, phone) as (
  values
    (1, 'Jordan Rivera',       'home',     'jordan.rivera@example.com', '555-0101'),
    (2, 'Priya Nair',          'home',     'priya.nair@example.com',    '555-0102'),
    (3, 'Maple Street Bakery', 'business', 'hello@maplebakery.example', '555-0103'),
    (4, 'Northside Dental',    'business', 'office@northside.example',  '555-0104'),
    (5, 'Harbor Fitness',      'business', 'manager@harborfit.example', '555-0105'),
    (6, 'Cedar Court Apartments',  'business', 'manager@cedarcourt.example', '555-0106'),
    (7, 'Lakeside Primary School', 'business', 'office@lakeside.example',    '555-0107'),
    (8, 'Copper Kettle Cafe',      'business', 'hello@copperkettle.example', '555-0108')
),
original_properties (n, label, address) as (
  values
    (1, 'Home',        '14 Sample Lane, Springfield, IL'),
    (2, 'Home',        '22 Example Court, Springfield, IL'),
    (3, 'Main shop',   '101 Demo Avenue, Springfield, IL'),
    (4, 'Second shop', '7 Placeholder Road, Springfield, IL'),
    (5, 'Clinic',      '330 Fiction Boulevard, Springfield, IL'),
    (6, 'Gym',         '58 Mockingbird Way, Springfield, IL'),
    (7, 'Building A', '1 Cedar Court, Springfield, IL'),
    (8, 'Building B', '2 Cedar Court, Springfield, IL'),
    (9, 'Building C', '3 Cedar Court, Springfield, IL'),
    (10, 'Building D', '4 Cedar Court, Springfield, IL'),
    (11, 'Main hall', '40 Lesson Street, Springfield, IL'),
    (12, 'Classrooms', '42 Lesson Street, Springfield, IL'),
    (13, 'Gym block', '44 Lesson Street, Springfield, IL'),
    (14, 'Cafe', '15 Teapot Row, Springfield, IL'),
    (15, 'Bakehouse', '17 Teapot Row, Springfield, IL')
),
original_equipment (n, type, brand, model, serial_number) as (
  values
    (1, 'Furnace',         'Northwind',    'NW-80', 'DEMO-0001'),
    (2, 'Air conditioner', 'Northwind',    'AC-24', 'DEMO-0002'),
    (3, 'Heat pump',       'Polaris Demo', 'HP-3',  'DEMO-0003'),
    (4, 'Rooftop unit',    'Skyline',      'RT-5',  'DEMO-0004'),
    (5, 'Boiler',          'Skyline',      'B-100', 'DEMO-0005'),
    (6, 'Air handler',     'Northwind',    'AH-9',  'DEMO-0006'),
    (7, 'Rooftop unit',    'Skyline',      'RT-10', 'DEMO-0007'),
    (8, 'Boiler', 'Skyline', 'B-200', 'DEMO-0008'),
    (9, 'Boiler', 'Skyline', 'B-200', 'DEMO-0009'),
    (10, 'Heat pump', 'Polaris Demo', 'HP-5', 'DEMO-0010'),
    (11, 'Heat pump', 'Polaris Demo', 'HP-5', 'DEMO-0011'),
    (12, 'Air handler', 'Northwind', 'AH-12', 'DEMO-0012'),
    (13, 'Furnace', 'Northwind', 'NW-90', 'DEMO-0013'),
    (14, 'Rooftop unit', 'Skyline', 'RT-15', 'DEMO-0014'),
    (15, 'Air conditioner', 'Northwind', 'AC-36', 'DEMO-0015'),
    (16, 'Furnace', 'Northwind', 'NW-60', 'DEMO-0016')
),
report (step, action, what, detail) as (
  -- Contracts, with everything that goes with them.
  select 1, 'DELETE, then rebuild', 'contract',
         c.name || ': ' || k.status || ', ' || k.start_date || ' to ' || k.end_date
         || ', $' || k.price
         || ' | visits: ' || (select count(*) from public.visits v where v.contract_id = k.id)
         || ', with notes: ' || (select count(*) from public.visits v
              where v.contract_id = k.id and v.notes is not null)
         || ', ticked boxes: ' || (select count(*)
              from public.visit_checklist_items i
              join public.visits v on v.id = i.visit_id
              where v.contract_id = k.id and i.done)
  from public.contracts k
  join public.customers c on c.id = k.customer_id
  where k.customer_id in (select id from demo_customers)

  union all
  -- Properties someone added to a demo customer.
  select 2, 'DELETE', 'added property', c.name || ': ' || p.label || ', ' || p.address
  from public.properties p
  join public.customers c on c.id = p.customer_id
  where p.customer_id in (select id from demo_customers)
    and p.id not in (select ('a0000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
                     from generate_series(1, 15) as n)

  union all
  -- Equipment someone added at a demo customer's property.
  select 3, 'DELETE', 'added equipment',
         c.name || ', ' || p.label || ': '
         || concat_ws(' · ', e.type, e.brand, e.model, e.serial_number)
  from public.equipment e
  join public.properties p on p.id = e.property_id
  join public.customers c on c.id = p.customer_id
  where p.customer_id in (select id from demo_customers)
    and e.id not in (select ('e0000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
                     from generate_series(1, 16) as n)

  union all
  -- Edits to the original records, which will be undone.
  select 4, 'PUT BACK', 'edited customer',
         c.name || ' goes back to: ' || o.name || ', ' || o.email || ', ' || o.phone
         || case when c.notes is not null then ' (notes are cleared)' else '' end
  from original_customers o
  join public.customers c
    on c.id = ('c0000000-0000-4000-8000-' || lpad(o.n::text, 12, '0'))::uuid
  where (c.name, c.type::text, c.email, c.phone, c.notes)
        is distinct from (o.name, o.type, o.email, o.phone, null)

  union all
  select 5, 'PUT BACK', 'edited property',
         p.label || ', ' || p.address || ' goes back to: ' || o.label || ', ' || o.address
  from original_properties o
  join public.properties p
    on p.id = ('a0000000-0000-4000-8000-' || lpad(o.n::text, 12, '0'))::uuid
  where (p.label, p.address) is distinct from (o.label, o.address)

  union all
  select 6, 'PUT BACK', 'edited equipment',
         concat_ws(' · ', e.type, e.brand, e.model, e.serial_number) || ' goes back to: '
         || concat_ws(' · ', o.type, o.brand, o.model, o.serial_number)
  from original_equipment o
  join public.equipment e
    on e.id = ('e0000000-0000-4000-8000-' || lpad(o.n::text, 12, '0'))::uuid
  where (e.type, e.brand, e.model, e.serial_number)
        is distinct from (o.type, o.brand, o.model, o.serial_number)

  union all
  -- Not demo data: listed so you can see it is safe.
  select 7, 'KEEP', 'other customer', c.name
  from public.customers c
  where c.id not in (select id from demo_customers)
)
select action, what, detail from report order by step, detail;
