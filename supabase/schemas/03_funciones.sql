-- ¿El usuario actual es administrador?
-- security definer: lee perfiles sin pasar por RLS (evita recursión en las políticas).
create function es_admin()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin'
  )
$$;

-- Crea el perfil (rol 'encargado') automáticamente al dar de alta un usuario.
create function crear_perfil()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id) values (new.id);
  return new;
end
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function crear_perfil();

-- Consumo neto (salidas - devoluciones) por empleado y artículo.
-- Las fechas se interpretan en hora local del negocio, no en UTC.
create function consumo_periodo(desde date, hasta date)
returns table (empleado text, codigo text, articulo text, tipo text, unidad text, total numeric)
language sql stable security invoker set search_path = '' as $$
  select e.nombre, a.codigo, a.nombre, a.tipo, a.unidad,
         sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end)
  from public.movimientos m
  join public.empleados e on e.id = m.empleado_id
  join public.articulos a on a.id = m.articulo_id
  where m.tipo in ('salida','devolucion')
    and m.estatus = 'activo'
    and m.fecha >= (desde::timestamp at time zone 'America/Mexico_City')
    and m.fecha <  ((hasta + 1)::timestamp at time zone 'America/Mexico_City')
  group by e.nombre, a.codigo, a.nombre, a.tipo, a.unidad
  order by e.nombre, a.nombre
$$;

-- Única forma de modificar un movimiento: cancelarlo (solo admin, con motivo).
create function cancelar_movimiento(p_id bigint, p_motivo text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede cancelar movimientos'
      using errcode = '42501';
  end if;

  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'El motivo de cancelación es obligatorio'
      using errcode = '22023';
  end if;

  update public.movimientos
  set estatus = 'cancelado',
      motivo_cancelacion = btrim(p_motivo),
      cancelado_por = auth.uid(),
      cancelado_en = now()
  where id = p_id and estatus = 'activo';

  if not found then
    raise exception 'El movimiento % no existe o ya está cancelado', p_id
      using errcode = 'P0002';
  end if;
end
$$;
