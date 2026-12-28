-- Agrega la unidad 'par' (la usan artículos del catálogo real).
alter table public.articulos drop constraint articulos_unidad_check;
alter table public.articulos add constraint articulos_unidad_check
  check (unidad in ('pieza','metro','par','caja','juego','rollo','kg','litro'));
