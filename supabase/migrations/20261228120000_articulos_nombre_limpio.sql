-- Nombres de artículo sin espacios extra y sin repetir (sin distinguir mayúsculas).
update public.articulos
  set nombre = regexp_replace(btrim(nombre), '\s+', ' ', 'g')
  where nombre <> regexp_replace(btrim(nombre), '\s+', ' ', 'g');

alter table public.articulos add constraint articulos_nombre_check
  check (nombre <> '' and nombre = btrim(nombre) and nombre !~ '\s{2,}');

create unique index articulos_nombre_unico on public.articulos (lower(nombre));
