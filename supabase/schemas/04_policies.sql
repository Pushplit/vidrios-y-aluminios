alter table perfiles enable row level security;
alter table empleados enable row level security;
alter table articulos enable row level security;
alter table movimientos enable row level security;
alter table clientes enable row level security;
alter table obras enable row level security;

create policy "ver perfiles" on perfiles for select to authenticated
  using (id = (select auth.uid()) or (select es_admin()));

create policy "leer" on empleados for select to authenticated using (true);
create policy "admin escribe" on empleados for all to authenticated
  using ((select es_admin())) with check ((select es_admin()));

create policy "leer" on articulos for select to authenticated using (true);
create policy "admin escribe" on articulos for all to authenticated
  using ((select es_admin())) with check ((select es_admin()));

-- Clientes y obras: el encargado puede darlos de alta al registrar una salida.
-- No se borran (se desactivan / cierran), para no perder el rastro.
create policy "leer" on clientes for select to authenticated using (true);
create policy "crear" on clientes for insert to authenticated with check (true);
create policy "editar" on clientes for update to authenticated using (true) with check (true);

create policy "leer" on obras for select to authenticated using (true);
create policy "crear" on obras for insert to authenticated with check (true);
create policy "editar" on obras for update to authenticated using (true) with check (true);

-- Movimientos: se leen y se registran. No hay política de update ni delete:
-- la única corrección posible es cancelar_movimiento().
create policy "leer" on movimientos for select to authenticated using (true);
create policy "registrar" on movimientos for insert to authenticated
  with check (creado_por = (select auth.uid()) and estatus = 'activo');

-- Fotos de artículos (bucket privado 'articulos', definido en config.toml).
create policy "leer fotos" on storage.objects for select to authenticated
  using (bucket_id = 'articulos');
create policy "admin sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'articulos' and (select public.es_admin()));
create policy "admin cambia fotos" on storage.objects for update to authenticated
  using (bucket_id = 'articulos' and (select public.es_admin()));
create policy "admin borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'articulos' and (select public.es_admin()));
