-- Gives the three demo logins their name and role. All people are invented.
-- Create the users in Authentication > Users first, then run this.
insert into public.profiles (id, full_name, role)
select u.id, d.full_name, d.role::public.app_role
from (values
  ('admin@example.com',      'Alex Admin',     'admin'),
  ('office@example.com',     'Olivia Office',  'office'),
  ('technician@example.com', 'Terry Tech',     'technician')
) as d (email, full_name, role)
join auth.users u on u.email = d.email
on conflict (id) do update
  set full_name = excluded.full_name, role = excluded.role;

-- You should see three rows.
select full_name, role from public.profiles order by role;
