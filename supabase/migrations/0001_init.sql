-- Juntinhos: schema, row level security and RPCs.
-- Money columns are bigint cents.

create extension if not exists pgcrypto;

-- ───────────── tables ─────────────
create table public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null default '#C6F432',
  created_at timestamptz not null default now()
);
create index members_couple_idx on public.members (couple_id);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  icon text not null check (icon in ('house','car','license','sofa','rings','plane','piggy')),
  target bigint not null check (target >= 0),
  deadline date,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index goals_couple_idx on public.goals (couple_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  icon text not null check (icon in ('cart','bolt','party','bus','dots')),
  sort_order int not null default 0
);
create index categories_couple_idx on public.categories (couple_id);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  type text not null check (type in ('deposit','expense','goal_in','goal_out')),
  amount bigint not null check (amount > 0),
  category_id uuid references public.categories (id) on delete set null,
  -- deleting a goal returns its money to the free balance
  goal_id uuid references public.goals (id) on delete set null,
  member_id uuid not null references public.members (id) on delete cascade,
  date date not null default current_date,
  note text check (char_length(note) <= 140),
  is_contribution boolean not null default false,
  created_at timestamptz not null default now()
);
create index transactions_couple_date_idx on public.transactions (couple_id, date desc);

-- incomes: [{memberId, income, contribution}], category_limits: [{categoryId, limit}]
create table public.month_plans (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  savings_target bigint not null default 0 check (savings_target >= 0),
  spending_limit bigint not null default 0 check (spending_limit >= 0),
  incomes jsonb not null default '[]'::jsonb,
  category_limits jsonb not null default '[]'::jsonb,
  unique (couple_id, month)
);

create table public.wedding_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price bigint not null default 0 check (price >= 0),
  bought boolean not null default false,
  sort_order int not null default 0
);
create index wedding_items_couple_idx on public.wedding_items (couple_id);

-- ───────────── helpers ─────────────
create or replace function public.my_couple_id()
returns uuid language sql stable security definer set search_path = public as $$
  select couple_id from public.members where id = auth.uid()
$$;

-- ───────────── row level security ─────────────
alter table public.couples enable row level security;
alter table public.members enable row level security;
alter table public.goals enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.month_plans enable row level security;
alter table public.wedding_items enable row level security;

create policy couples_read on public.couples for select using (id = public.my_couple_id());
create policy couples_update on public.couples for update using (id = public.my_couple_id());

create policy members_read on public.members for select using (couple_id = public.my_couple_id());
create policy members_update_self on public.members for update
  using (id = auth.uid()) with check (couple_id = public.my_couple_id());

do $$
declare t text;
begin
  foreach t in array array['goals','categories','month_plans','wedding_items'] loop
    execute format(
      'create policy %1$s_all on public.%1$s for all using (couple_id = public.my_couple_id()) with check (couple_id = public.my_couple_id())', t);
  end loop;
end $$;

-- transactions: also check that member/goal/category belong to the same couple
create policy transactions_all on public.transactions for all
  using (couple_id = public.my_couple_id())
  with check (
    couple_id = public.my_couple_id()
    and member_id in (select id from public.members where couple_id = public.my_couple_id())
    and (goal_id is null or goal_id in (select id from public.goals where couple_id = public.my_couple_id()))
    and (category_id is null or category_id in (select id from public.categories where couple_id = public.my_couple_id()))
  );

-- ───────────── RPCs ─────────────
create or replace function public.new_invite_code()
returns text language plpgsql set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.couples where invite_code = code);
  end loop;
  return code;
end $$;

create or replace function public.create_couple(p_name text, p_member_name text)
returns public.couples language plpgsql security definer set search_path = public as $$
declare c public.couples;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.members where id = auth.uid()) then raise exception 'already_member'; end if;

  insert into public.couples (name, invite_code) values (trim(p_name), public.new_invite_code()) returning * into c;
  insert into public.members (id, couple_id, name, color) values (auth.uid(), c.id, trim(p_member_name), '#C6F432');

  insert into public.goals (couple_id, name, icon, target, sort_order) values
    (c.id, 'Casa', 'house', 0, 0),
    (c.id, 'Carro', 'car', 0, 1),
    (c.id, 'Habilitação', 'license', 0, 2),
    (c.id, 'Móveis', 'sofa', 0, 3),
    (c.id, 'Casamento', 'rings', 0, 4);

  insert into public.categories (couple_id, name, icon, sort_order) values
    (c.id, 'Mercado', 'cart', 0),
    (c.id, 'Contas da casa', 'bolt', 1),
    (c.id, 'Lazer', 'party', 2),
    (c.id, 'Transporte', 'bus', 3),
    (c.id, 'Outros', 'dots', 4);
  return c;
end $$;

create or replace function public.join_couple(p_code text, p_member_name text)
returns public.couples language plpgsql security definer set search_path = public as $$
declare c public.couples;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.members where id = auth.uid()) then raise exception 'already_member'; end if;

  select * into c from public.couples where invite_code = upper(trim(p_code)) for update;
  if not found then raise exception 'invalid_code'; end if;
  if (select count(*) from public.members where couple_id = c.id) >= 2 then raise exception 'couple_full'; end if;

  insert into public.members (id, couple_id, name, color) values (auth.uid(), c.id, trim(p_member_name), '#FFB38A');
  return c;
end $$;

revoke all on function public.create_couple(text, text) from public, anon;
revoke all on function public.join_couple(text, text) from public, anon;
revoke all on function public.new_invite_code() from public, anon, authenticated;
grant execute on function public.create_couple(text, text) to authenticated;
grant execute on function public.join_couple(text, text) to authenticated;

-- ───────────── realtime ─────────────
alter publication supabase_realtime add table
  public.transactions, public.goals, public.categories, public.month_plans, public.wedding_items, public.members;
