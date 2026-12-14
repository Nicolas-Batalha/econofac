-- Juntinhos: "Precisamos" — shared lists of things the couple needs to buy.
create table public.need_lists (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  icon text not null check (icon in ('cart','food','bolt','house','bus','fuel','health','pet','shirt','party','gift','book','phone','makeup','dots')),
  category_id uuid references public.categories (id) on delete set null,
  sort_order int not null default 0
);
create index need_lists_couple_idx on public.need_lists (couple_id);

create table public.need_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  list_id uuid not null references public.need_lists (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price bigint check (price is null or price >= 0),
  requested_by uuid not null references public.members (id) on delete cascade,
  bought_at timestamptz,
  created_at timestamptz not null default now()
);
create index need_items_couple_idx on public.need_items (couple_id);

alter table public.need_lists enable row level security;
alter table public.need_items enable row level security;

create policy need_lists_all on public.need_lists for all
  using (couple_id = public.my_couple_id())
  with check (
    couple_id = public.my_couple_id()
    and (category_id is null or category_id in (select id from public.categories where couple_id = public.my_couple_id()))
  );

create policy need_items_all on public.need_items for all
  using (couple_id = public.my_couple_id())
  with check (
    couple_id = public.my_couple_id()
    and list_id in (select id from public.need_lists where couple_id = public.my_couple_id())
    and requested_by in (select id from public.members where couple_id = public.my_couple_id())
  );

alter publication supabase_realtime add table public.need_lists, public.need_items;

-- categories may use the new makeup icon too
alter table public.categories drop constraint categories_icon_check;
alter table public.categories add constraint categories_icon_check
  check (icon in ('cart','food','bolt','house','bus','fuel','health','pet','shirt','party','gift','book','phone','makeup','dots'));

-- existing couples get the starter lists
insert into public.need_lists (couple_id, name, icon, sort_order)
select c.id, l.name, l.icon, l.sort_order
from public.couples c
cross join (values ('Casa', 'house', 0), ('Maquiagem', 'makeup', 1)) as l (name, icon, sort_order);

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

  insert into public.need_lists (couple_id, name, icon, sort_order) values
    (c.id, 'Casa', 'house', 0),
    (c.id, 'Maquiagem', 'makeup', 1);
  return c;
end $$;
