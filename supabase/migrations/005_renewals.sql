-- Phase 5: renewing contracts and recording lost renewals.
-- Run once in the Supabase SQL Editor. "All of it or none of it".
begin;

alter table public.contracts
  add column previous_contract_id uuid,
  add column lost_on date,
  add column lost_reason text check (char_length(lost_reason) <= 500);

-- A renewal must belong to the same customer as the contract it replaces.
alter table public.contracts
  add foreign key (previous_contract_id, customer_id)
  references public.contracts (id, customer_id);

-- No duplicates: a contract can have only one renewal that is not cancelled.
create unique index one_renewal_per_contract
  on public.contracts (previous_contract_id)
  where status <> 'cancelled';

-- Create the draft that renews a contract. Asking twice returns the same draft.
create function public.renew_contract(p_contract_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.contracts;
  v_new uuid;
begin
  if (private.current_user_role() in ('admin', 'office')) is not true then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  -- Lock the old contract, so a second click waits for the first.
  select * into v_old from public.contracts
  where id = p_contract_id for update;
  if not found then
    raise exception 'Contract not found' using errcode = 'P0002';
  end if;

  -- Already renewed (or a draft is waiting)? Hand that one back.
  select id into v_new from public.contracts
  where previous_contract_id = p_contract_id and status <> 'cancelled';
  if found then
    return v_new;
  end if;

  if v_old.status <> 'active' then
    raise exception 'Only an active contract can be renewed' using errcode = '55000';
  end if;

  -- Same terms, starting the day after the old one ends.
  insert into public.contracts
    (customer_id, start_date, visits_per_year, price, previous_contract_id)
  values
    (v_old.customer_id, v_old.end_date + 1, v_old.visits_per_year,
     v_old.price, v_old.id)
  returning id into v_new;

  insert into public.contract_properties (contract_id, property_id, customer_id)
  select v_new, property_id, customer_id
  from public.contract_properties where contract_id = p_contract_id;

  -- If it was marked lost, the customer has come back.
  update public.contracts set lost_on = null, lost_reason = null
  where id = p_contract_id;

  return v_new;
end;
$$;

-- Record that the customer is not renewing.
create function public.mark_contract_lost(p_contract_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.contracts;
begin
  if (private.current_user_role() in ('admin', 'office')) is not true then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if nullif(btrim(p_reason), '') is null then
    raise exception 'Give a reason' using errcode = '22023';
  end if;

  select * into v_old from public.contracts
  where id = p_contract_id for update;
  if not found then
    raise exception 'Contract not found' using errcode = 'P0002';
  end if;
  if v_old.status <> 'active' or v_old.lost_on is not null then
    raise exception 'This contract cannot be marked lost' using errcode = '55000';
  end if;
  if exists (select 1 from public.contracts
             where previous_contract_id = p_contract_id
               and status <> 'cancelled') then
    raise exception 'It already has a renewal' using errcode = '55006';
  end if;

  update public.contracts
  set lost_on = current_date, lost_reason = btrim(p_reason)
  where id = p_contract_id;
end;
$$;

-- Functions are open to everyone by default, so close them first.
revoke all on function public.renew_contract(uuid) from public, anon, authenticated;
revoke all on function public.mark_contract_lost(uuid, text)
  from public, anon, authenticated;
grant execute on function public.renew_contract(uuid) to authenticated;
grant execute on function public.mark_contract_lost(uuid, text) to authenticated;

-- No new table grants or policies are needed. The existing contract rules
-- already limit reading to admin and office. The new columns are left out of
-- the insert and update grants, so only the functions above can fill them.
commit;
