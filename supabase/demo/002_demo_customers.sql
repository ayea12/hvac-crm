-- Invented customers for the demo. Safe to run again: existing rows are skipped.
begin;

insert into public.customers (id, name, type, email, phone) values
  ('c0000000-0000-4000-8000-000000000001', 'Jordan Rivera',        'home',     'jordan.rivera@example.com', '555-0101'),
  ('c0000000-0000-4000-8000-000000000002', 'Priya Nair',           'home',     'priya.nair@example.com',    '555-0102'),
  ('c0000000-0000-4000-8000-000000000003', 'Maple Street Bakery',  'business', 'hello@maplebakery.example', '555-0103'),
  ('c0000000-0000-4000-8000-000000000004', 'Northside Dental',     'business', 'office@northside.example',  '555-0104'),
  ('c0000000-0000-4000-8000-000000000005', 'Harbor Fitness',       'business', 'manager@harborfit.example', '555-0105')
on conflict (id) do nothing;

insert into public.properties (id, customer_id, label, address) values
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Home',          '14 Sample Lane, Springfield, IL'),
  ('a0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 'Home',          '22 Example Court, Springfield, IL'),
  ('a0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', 'Main shop',     '101 Demo Avenue, Springfield, IL'),
  ('a0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000003', 'Second shop',   '7 Placeholder Road, Springfield, IL'),
  ('a0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000004', 'Clinic',        '330 Fiction Boulevard, Springfield, IL'),
  ('a0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000005', 'Gym',           '58 Mockingbird Way, Springfield, IL')
on conflict (id) do nothing;

insert into public.equipment (id, property_id, type, brand, model, serial_number) values
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Furnace',         'Northwind', 'NW-80',  'DEMO-0001'),
  ('e0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Air conditioner', 'Northwind', 'AC-24',  'DEMO-0002'),
  ('e0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000002', 'Heat pump',       'Polaris Demo', 'HP-3', 'DEMO-0003'),
  ('e0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000003', 'Rooftop unit',    'Skyline',   'RT-5',   'DEMO-0004'),
  ('e0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004', 'Boiler',          'Skyline',   'B-100',  'DEMO-0005'),
  ('e0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000005', 'Air handler',     'Northwind', 'AH-9',   'DEMO-0006'),
  ('e0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000006', 'Rooftop unit',    'Skyline',   'RT-10',  'DEMO-0007')
on conflict (id) do nothing;

commit;

-- You should see at least 5, 6 and 7.
select (select count(*) from public.customers)  as customers,
       (select count(*) from public.properties) as properties,
       (select count(*) from public.equipment)  as equipment;
