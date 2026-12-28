-- Invented contracts. Dates are counted from today, so some renewals are
-- always coming due. Safe to run again.
begin;

-- activate_contract checks who is calling. This tells the database "run as the
-- demo admin" until the end of this script.
select set_config('request.jwt.claims', json_build_object('sub', id)::text, true)
from auth.users where email = 'admin@example.com';

-- "ends_in" = days from today until the contract ends.
create temporary table demo (n int, customer int, ends_in int, visits int, price numeric)
  on commit drop;
insert into demo values
  (1, 1,   5, 2,  240),
  (2, 2,  25, 2,  260),
  (3, 3,  55, 4, 1200),
  (4, 4, 300, 4,  900),
  (5, 5, -10, 2,  800),   -- already ended
  (6, 1, 364, 2,  250);   -- stays a draft

insert into public.contracts (id, customer_id, start_date, visits_per_year, price)
select ('d0000000-0000-4000-8000-00000000000' || n)::uuid,
       ('c0000000-0000-4000-8000-00000000000' || customer)::uuid,
       (current_date + ends_in + 1 - interval '1 year')::date, visits, price
from demo
on conflict (id) do nothing;

-- Each demo contract covers all of its customer's properties.
insert into public.contract_properties (contract_id, property_id, customer_id)
select c.id, p.id, c.customer_id
from public.contracts c
join public.properties p on p.customer_id = c.customer_id
where c.id::text like 'd0000000-%' and c.status = 'draft'
on conflict do nothing;

select public.activate_contract(id) from public.contracts
where id::text like 'd0000000-%' and status = 'draft'
  and id <> 'd0000000-0000-4000-8000-000000000006';

-- Visits more than two weeks old count as done by the demo technician.
update public.visits v
set status = 'completed', completed_at = v.scheduled_date,
    technician_id = (select id from auth.users where email = 'technician@example.com')
where v.contract_id::text like 'd0000000-%'
  and v.status = 'planned' and v.scheduled_date < current_date - 14;

commit;

-- You should see at least 1 draft and 5 active.
select status, count(*) from public.contracts group by status order by status;
