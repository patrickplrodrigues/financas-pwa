-- ============================================================================
-- Finanças PWA (Patrick & Sofia) — Supabase PostgreSQL Schema + Hardened RLS
-- ============================================================================

create schema if not exists private;

-- 1. Households & Membership (2-person shared private household)
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Patrick & Sofia',
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  partner_id text not null check (partner_id in ('patrick', 'sofia')),
  display_name text not null,
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- 2. Main synced household state tables
create table if not exists public.fiscal_years (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  year integer not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  unique (household_id, year)
);

create table if not exists public.household_modules (
  household_id uuid primary key references public.households(id) on delete cascade,
  side_ledgers jsonb not null default '[]'::jsonb,
  trips jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

-- Indexes for RLS lookups
create index if not exists idx_household_members_user_id on public.household_members (user_id);
create index if not exists idx_fiscal_years_household_id on public.fiscal_years (household_id);

-- 3. Private SECURITY DEFINER helper (non-exposed schema, strict search_path, auth.uid() check)
create or replace function private.is_household_member(hid uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members hm
    where hm.household_id = hid
      and hm.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_household_member(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_household_member(uuid) to authenticated;

-- 4. Enable Row Level Security (RLS) on all public tables
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.fiscal_years enable row level security;
alter table public.household_modules enable row level security;

-- Households
drop policy if exists "Members can view household" on public.households;
create policy "Members can view household"
  on public.households for select
  to authenticated
  using (private.is_household_member(id));

drop policy if exists "Members can update household" on public.households;
create policy "Members can update household"
  on public.households for update
  to authenticated
  using (private.is_household_member(id))
  with check (private.is_household_member(id));

-- Household members
drop policy if exists "Members can view household_members" on public.household_members;
create policy "Members can view household_members"
  on public.household_members for select
  to authenticated
  using (private.is_household_member(household_id));

-- Fiscal years: full shared read/write for household members
drop policy if exists "Members can select fiscal_years" on public.fiscal_years;
create policy "Members can select fiscal_years"
  on public.fiscal_years for select
  to authenticated
  using (private.is_household_member(household_id));

drop policy if exists "Members can insert fiscal_years" on public.fiscal_years;
create policy "Members can insert fiscal_years"
  on public.fiscal_years for insert
  to authenticated
  with check (private.is_household_member(household_id));

drop policy if exists "Members can update fiscal_years" on public.fiscal_years;
create policy "Members can update fiscal_years"
  on public.fiscal_years for update
  to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

drop policy if exists "Members can delete fiscal_years" on public.fiscal_years;
create policy "Members can delete fiscal_years"
  on public.fiscal_years for delete
  to authenticated
  using (private.is_household_member(household_id));

-- Household modules (side ledgers & trip splitters)
drop policy if exists "Members can select household_modules" on public.household_modules;
create policy "Members can select household_modules"
  on public.household_modules for select
  to authenticated
  using (private.is_household_member(household_id));

drop policy if exists "Members can insert household_modules" on public.household_modules;
create policy "Members can insert household_modules"
  on public.household_modules for insert
  to authenticated
  with check (private.is_household_member(household_id));

drop policy if exists "Members can update household_modules" on public.household_modules;
create policy "Members can update household_modules"
  on public.household_modules for update
  to authenticated
  using (private.is_household_member(household_id))
  with check (private.is_household_member(household_id));

-- 5. Enable Realtime subscriptions on fiscal_years & household_modules
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'fiscal_years'
  ) then
    alter publication supabase_realtime add table public.fiscal_years;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'household_modules'
  ) then
    alter publication supabase_realtime add table public.household_modules;
  end if;
end $$;
