-- Redes sociales de la tienda (editables desde Configuración).
alter table public.store_settings
  add column instagram_url text not null default '' check (instagram_url = '' or instagram_url ~ '^https://'),
  add column facebook_url text not null default '' check (facebook_url = '' or facebook_url ~ '^https://');
update public.store_settings set
  instagram_url = 'https://www.instagram.com/universo_deco/',
  facebook_url = 'https://www.facebook.com/p/Universo-Deco-100063633728273/'
where id = 1;
