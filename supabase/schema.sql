-- ============================================================================
-- NossoBolso — Schema Supabase (PostgreSQL + RLS + Realtime + RPCs)
-- Hardened following Supabase & Postgres best practices.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Perfis de usuários
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  email text not null default '' check (char_length(email) <= 200),
  household_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Espaços do casal (households)
create table if not exists public.households (
  id text primary key,
  name text not null check (char_length(name) between 1 and 80),
  invite_code text not null unique check (invite_code ~ '^[A-Z0-9]{6}$'),
  created_by_uid text not null,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  member_names jsonb not null default '{}'::jsonb,
  split_ratio_owner double precision not null default 0.5 check (split_ratio_owner >= 0 and split_ratio_owner <= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  drop constraint if exists profiles_household_id_fkey;
alter table public.profiles
  add constraint profiles_household_id_fkey
  foreign key (household_id) references public.households(id) on delete set null;
create index if not exists idx_profiles_household_id on public.profiles (household_id);

-- 3. Convites de 6 caracteres
create table if not exists public.invites (
  code text primary key check (code ~ '^[A-Z0-9]{6}$'),
  household_id text not null references public.households(id) on delete cascade,
  created_by_uid text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_invites_household_id on public.invites (household_id);

-- 4. Lançamentos
create table if not exists public.transactions (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  type text not null check (type in ('EXPENSE', 'INCOME')),
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  category text not null check (char_length(category) between 1 and 60),
  scope text not null check (scope in ('SHARED', 'PERSONAL')),
  owner_uid text,
  paid_by_uid text not null,
  description text not null check (char_length(description) between 1 and 160),
  year_month text not null check (year_month ~ '^\d{4}-\d{2}$'),
  date_millis bigint not null check (date_millis > 0),
  recurring_bill_id text,
  created_by_uid text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_transactions_household_date on public.transactions (household_id, date_millis desc);
create index if not exists idx_transactions_household_ym on public.transactions (household_id, year_month);

-- 5. Orçamentos mensais por categoria
create table if not exists public.budgets (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  category text not null check (char_length(category) between 1 and 60),
  monthly_limit numeric(14,2) not null check (monthly_limit > 0 and monthly_limit <= 10000000),
  updated_by_uid text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_budgets_household on public.budgets (household_id);

-- 6. Contas fixas recorrentes
create table if not exists public.recurring_bills (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  title text not null check (char_length(title) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  category text not null check (char_length(category) between 1 and 60),
  scope text not null check (scope in ('SHARED', 'PERSONAL')),
  owner_uid text,
  due_day integer not null check (due_day between 1 and 31),
  active boolean not null default true,
  created_by_uid text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_recurring_bills_household on public.recurring_bills (household_id, due_day);

-- 7. Baixas de contas fixas
create table if not exists public.bill_payments (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  bill_id text not null references public.recurring_bills(id) on delete cascade,
  year_month text not null check (year_month ~ '^\d{4}-\d{2}$'),
  transaction_id text references public.transactions(id) on delete set null,
  paid_by_uid text not null,
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, bill_id, year_month)
);
create index if not exists idx_bill_payments_household on public.bill_payments (household_id);
create index if not exists idx_bill_payments_bill_id on public.bill_payments (bill_id);
create index if not exists idx_bill_payments_tx_id on public.bill_payments (transaction_id);

-- 8. Metas financeiras
create table if not exists public.goals (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  title text not null check (char_length(title) between 1 and 100),
  category text not null check (char_length(category) between 1 and 60),
  target_amount numeric(14,2) not null check (target_amount > 0 and target_amount <= 100000000),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0),
  target_date text,
  note text,
  created_by_uid text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_goals_household on public.goals (household_id);

-- 9. Aportes em metas
create table if not exists public.goal_contributions (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  goal_id text not null references public.goals(id) on delete cascade,
  member_uids text[] not null check (array_length(member_uids, 1) between 1 and 2),
  amount numeric(14,2) not null check (amount > 0 and amount <= 100000000),
  contributed_by_uid text not null,
  note text,
  date_millis bigint not null check (date_millis > 0),
  created_by_uid text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_goal_contributions_household on public.goal_contributions (household_id);
create index if not exists idx_goal_contributions_goal on public.goal_contributions (goal_id, date_millis desc);

-- ============================================================================
-- Helper de autorização (evita recursão em RLS)
-- ============================================================================

create or replace function public.is_household_member(p_household_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.households h
    where h.id = p_household_id
      and (select auth.uid()) is not null
      and (select auth.uid())::text = any(h.member_uids)
  );
$$;

revoke execute on function public.is_household_member(text) from public, anon;
grant execute on function public.is_household_member(text) to authenticated;

-- ============================================================================
-- Grants explícitos na API REST (somente authenticated)
-- ============================================================================

revoke all on table
  public.profiles,
  public.households,
  public.invites,
  public.transactions,
  public.budgets,
  public.recurring_bills,
  public.bill_payments,
  public.goals,
  public.goal_contributions
from anon;

grant select, insert, update on table public.profiles to authenticated;
grant select, update on table public.households to authenticated;
grant select on table public.invites to authenticated;
grant select, insert, update, delete on table
  public.transactions,
  public.budgets,
  public.recurring_bills,
  public.bill_payments,
  public.goals,
  public.goal_contributions
to authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.invites enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.recurring_bills enable row level security;
alter table public.bill_payments enable row level security;
alter table public.goals enable row level security;
alter table public.goal_contributions enable row level security;

-- profiles: cada usuário acessa apenas o próprio perfil
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- households: leitura/atualização somente por membros
drop policy if exists households_select_member on public.households;
create policy households_select_member on public.households
  for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid())::text = any(member_uids));
drop policy if exists households_update_member on public.households;
create policy households_update_member on public.households
  for update to authenticated
  using ((select auth.uid()) is not null and (select auth.uid())::text = any(member_uids))
  with check ((select auth.uid()) is not null and (select auth.uid())::text = any(member_uids));

-- invites: leitura somente por membros do espaço
drop policy if exists invites_select_member on public.invites;
create policy invites_select_member on public.invites
  for select to authenticated
  using (public.is_household_member(household_id));

-- Demais tabelas vinculadas ao household
drop policy if exists transactions_all_member on public.transactions;
create policy transactions_all_member on public.transactions
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and (select auth.uid())::text = any(member_uids));

drop policy if exists budgets_all_member on public.budgets;
create policy budgets_all_member on public.budgets
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and (select auth.uid())::text = any(member_uids));

drop policy if exists recurring_bills_all_member on public.recurring_bills;
create policy recurring_bills_all_member on public.recurring_bills
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and (select auth.uid())::text = any(member_uids));

drop policy if exists bill_payments_all_member on public.bill_payments;
create policy bill_payments_all_member on public.bill_payments
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and (select auth.uid())::text = any(member_uids));

drop policy if exists goals_all_member on public.goals;
create policy goals_all_member on public.goals
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and (select auth.uid())::text = any(member_uids));

drop policy if exists goal_contributions_all_member on public.goal_contributions;
create policy goal_contributions_all_member on public.goal_contributions
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and (select auth.uid())::text = any(member_uids));

-- ============================================================================
-- RPCs atômicas
-- ============================================================================

create or replace function public.create_household_with_invite(
  p_household_id text,
  p_invite_code text,
  p_name text,
  p_split_ratio_owner double precision,
  p_display_name text
)
returns public.households
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_uid_text text;
  v_hh public.households;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;
  v_uid_text := v_uid::text;

  insert into public.households (
    id, name, invite_code, created_by_uid, member_uids, member_names, split_ratio_owner
  ) values (
    p_household_id,
    left(btrim(p_name), 80),
    upper(left(btrim(p_invite_code), 6)),
    v_uid_text,
    array[v_uid_text],
    jsonb_build_object(v_uid_text, left(coalesce(nullif(btrim(p_display_name), ''), 'Você'), 120)),
    greatest(0, least(1, p_split_ratio_owner))
  )
  returning * into v_hh;

  insert into public.invites (code, household_id, created_by_uid, active)
  values (v_hh.invite_code, v_hh.id, v_uid_text, true);

  update public.profiles
  set household_id = v_hh.id,
      display_name = left(coalesce(nullif(btrim(p_display_name), ''), display_name), 120),
      updated_at = now()
  where user_id = v_uid;

  return v_hh;
end;
$$;

create or replace function public.join_household_by_code(
  p_code text,
  p_display_name text
)
returns public.households
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_uid_text text;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_invite public.invites;
  v_hh public.households;
  v_name text := left(coalesce(nullif(btrim(p_display_name), ''), 'Parceiro(a)'), 120);
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;
  if char_length(v_code) <> 6 then
    raise exception 'O código de convite deve ter exatamente 6 caracteres.';
  end if;
  v_uid_text := v_uid::text;

  select * into v_invite from public.invites where code = v_code;
  if not found then
    raise exception 'Código de convite não encontrado.';
  end if;
  if not v_invite.active then
    raise exception 'Este convite não está mais ativo.';
  end if;

  select * into v_hh from public.households where id = v_invite.household_id for update;
  if not found then
    raise exception 'Espaço do casal não encontrado.';
  end if;

  if not (v_uid_text = any(v_hh.member_uids)) then
    if coalesce(array_length(v_hh.member_uids, 1), 0) >= 2 then
      raise exception 'Este espaço já possui 2 membros cadastrados.';
    end if;

    update public.households
    set member_uids = array_append(member_uids, v_uid_text),
        member_names = member_names || jsonb_build_object(v_uid_text, v_name),
        updated_at = now()
    where id = v_hh.id
    returning * into v_hh;

    -- Sincroniza member_uids nos registros existentes do espaço
    update public.transactions set member_uids = v_hh.member_uids where household_id = v_hh.id;
    update public.budgets set member_uids = v_hh.member_uids where household_id = v_hh.id;
    update public.recurring_bills set member_uids = v_hh.member_uids where household_id = v_hh.id;
    update public.bill_payments set member_uids = v_hh.member_uids where household_id = v_hh.id;
    update public.goals set member_uids = v_hh.member_uids where household_id = v_hh.id;
    update public.goal_contributions set member_uids = v_hh.member_uids where household_id = v_hh.id;
  else
    update public.households
    set member_names = member_names || jsonb_build_object(v_uid_text, v_name),
        updated_at = now()
    where id = v_hh.id
    returning * into v_hh;
  end if;

  update public.profiles
  set household_id = v_hh.id,
      display_name = v_name,
      updated_at = now()
  where user_id = v_uid;

  return v_hh;
end;
$$;

create or replace function public.pay_recurring_bill(
  p_household_id text,
  p_bill_id text,
  p_payment_id text,
  p_tx_id text,
  p_year_month text,
  p_paid_by_uid text,
  p_amount numeric,
  p_date_millis bigint,
  p_created_by_uid text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_hh public.households;
  v_bill public.recurring_bills;
begin
  if auth.uid() is null or not public.is_household_member(p_household_id) then
    raise exception 'Sem permissão neste espaço.';
  end if;
  select * into v_hh from public.households where id = p_household_id;
  select * into v_bill from public.recurring_bills where id = p_bill_id and household_id = p_household_id;
  if not found then
    raise exception 'Conta fixa não encontrada.';
  end if;

  insert into public.transactions (
    id, household_id, member_uids, type, amount, category, scope,
    owner_uid, paid_by_uid, description, year_month, date_millis,
    recurring_bill_id, created_by_uid
  ) values (
    p_tx_id,
    p_household_id,
    v_hh.member_uids,
    'EXPENSE',
    round(greatest(0.01, p_amount), 2),
    v_bill.category,
    v_bill.scope,
    case when v_bill.scope = 'PERSONAL' then coalesce(v_bill.owner_uid, p_paid_by_uid) else null end,
    p_paid_by_uid,
    left(v_bill.title, 160),
    p_year_month,
    p_date_millis,
    v_bill.id,
    p_created_by_uid
  );

  insert into public.bill_payments (
    id, household_id, member_uids, bill_id, year_month, transaction_id, paid_by_uid, amount
  ) values (
    p_payment_id,
    p_household_id,
    v_hh.member_uids,
    v_bill.id,
    p_year_month,
    p_tx_id,
    p_paid_by_uid,
    round(greatest(0.01, p_amount), 2)
  );
end;
$$;

create or replace function public.undo_bill_payment(
  p_household_id text,
  p_payment_id text,
  p_tx_id text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_household_member(p_household_id) then
    raise exception 'Sem permissão neste espaço.';
  end if;
  delete from public.bill_payments where household_id = p_household_id and id = p_payment_id;
  if p_tx_id is not null then
    delete from public.transactions where household_id = p_household_id and id = p_tx_id;
  end if;
end;
$$;

create or replace function public.add_goal_contribution(
  p_household_id text,
  p_goal_id text,
  p_contribution_id text,
  p_amount numeric,
  p_contributed_by_uid text,
  p_note text,
  p_date_millis bigint,
  p_created_by_uid text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_hh public.households;
  v_safe numeric(14,2) := round(greatest(0.01, p_amount), 2);
begin
  if auth.uid() is null or not public.is_household_member(p_household_id) then
    raise exception 'Sem permissão neste espaço.';
  end if;
  select * into v_hh from public.households where id = p_household_id;

  insert into public.goal_contributions (
    id, household_id, goal_id, member_uids, amount, contributed_by_uid, note, date_millis, created_by_uid
  ) values (
    p_contribution_id,
    p_household_id,
    p_goal_id,
    v_hh.member_uids,
    v_safe,
    p_contributed_by_uid,
    nullif(left(btrim(coalesce(p_note, '')), 200), ''),
    p_date_millis,
    p_created_by_uid
  );

  update public.goals
  set current_amount = current_amount + v_safe,
      updated_at = now()
  where id = p_goal_id and household_id = p_household_id;
end;
$$;

create or replace function public.delete_goal_contribution(
  p_household_id text,
  p_goal_id text,
  p_contribution_id text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_amount numeric(14,2);
begin
  if auth.uid() is null or not public.is_household_member(p_household_id) then
    raise exception 'Sem permissão neste espaço.';
  end if;

  delete from public.goal_contributions
  where household_id = p_household_id
    and goal_id = p_goal_id
    and id = p_contribution_id
  returning amount into v_amount;

  if v_amount is not null then
    update public.goals
    set current_amount = greatest(0, current_amount - v_amount),
        updated_at = now()
    where id = p_goal_id and household_id = p_household_id;
  end if;
end;
$$;

-- Restringe execução das RPCs apenas a usuários autenticados
revoke execute on function public.create_household_with_invite(text, text, text, double precision, text) from public, anon;
revoke execute on function public.join_household_by_code(text, text) from public, anon;
revoke execute on function public.pay_recurring_bill(text, text, text, text, text, text, numeric, bigint, text) from public, anon;
revoke execute on function public.undo_bill_payment(text, text, text) from public, anon;
revoke execute on function public.add_goal_contribution(text, text, text, numeric, text, text, bigint, text) from public, anon;
revoke execute on function public.delete_goal_contribution(text, text, text) from public, anon;

grant execute on function public.create_household_with_invite(text, text, text, double precision, text) to authenticated;
grant execute on function public.join_household_by_code(text, text) to authenticated;
grant execute on function public.pay_recurring_bill(text, text, text, text, text, text, numeric, bigint, text) to authenticated;
grant execute on function public.undo_bill_payment(text, text, text) to authenticated;
grant execute on function public.add_goal_contribution(text, text, text, numeric, text, text, bigint, text) to authenticated;
grant execute on function public.delete_goal_contribution(text, text, text) to authenticated;

-- ============================================================================
-- Realtime (atualizações instantâneas entre o casal)
-- ============================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'households',
    'transactions',
    'budgets',
    'recurring_bills',
    'bill_payments',
    'goals',
    'goal_contributions'
  ] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
