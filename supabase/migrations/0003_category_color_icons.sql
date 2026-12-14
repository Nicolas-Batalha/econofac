-- Juntinhos: categories get an optional colour and a wider icon set.
alter table public.categories
  add column color text check (color is null or color ~ '^#[0-9A-Fa-f]{6}$');

alter table public.categories drop constraint categories_icon_check;
alter table public.categories add constraint categories_icon_check
  check (icon in ('cart','food','bolt','house','bus','fuel','health','pet','shirt','party','gift','book','phone','dots'));
