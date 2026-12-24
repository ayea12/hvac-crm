-- Phase 1: staff profiles and roles.
-- Run once in the Supabase SQL Editor. begin/commit means "all of it or none of it".
begin;

-- The only three roles the database will accept.
create type public.app_role as enum ('admin', 'office', 'technician');

-- One row per staff member. The id is the same id as their Supabase login.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role public.app_role not null,
  created_at timestamptz not null default now()
);

-- Turn on Row Level Security: no row is reachable unless a policy allows it.
alter table public.profiles enable row level security;

-- GRANTs: start from nothing, then allow logged-in users to READ only.
-- There is no insert, update or delete grant, so nobody can change a role
-- through the app. "anon" (not logged in) gets nothing at all.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- A helper that answers "what is my role?". The policy below cannot query
-- profiles directly, because that would trigger itself forever.
-- "security definer" lets the function read the table past RLS, so it lives in
-- a "private" schema that the web API does not expose.
create schema if not exists private;

create function private.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

revoke all on function private.current_user_role() from public;
grant usage on schema private to authenticated;
grant execute on function private.current_user_role() to authenticated;

-- Who can see which rows:
--   everyone logged in: their own row
--   admin: all rows
--   office: also the technicians
create policy "read profiles by role"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or (select private.current_user_role()) = 'admin'
  or ((select private.current_user_role()) = 'office' and role = 'technician')
);

commit;
