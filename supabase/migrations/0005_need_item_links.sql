-- Juntinhos: product link and photo on "Precisamos" items.
alter table public.need_items
  add column url text check (url is null or (char_length(url) <= 2000 and url ~* '^https?://')),
  add column image_url text check (image_url is null or (char_length(image_url) <= 2000 and image_url ~* '^https?://'));
