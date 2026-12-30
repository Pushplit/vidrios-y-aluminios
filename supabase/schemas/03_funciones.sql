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
      using errcode = 'PT404';
  end if;
end
$$;

-- Importa artículos en bloque (todo o nada). Si el código ya existe, lo actualiza;
-- si es nuevo y trae stock_inicial > 0, registra una entrada por esa cantidad.
-- security invoker: aplican las políticas (solo admin escribe artículos).
create function importar_articulos(p_filas jsonb)
returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  r jsonb;
  v_id bigint;
  v_nuevo boolean;
  v_stock numeric;
  n_nuevos int := 0;
  n_actualizados int := 0;
  n_entradas int := 0;
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede importar artículos'
      using errcode = '42501';
  end if;

  for r in select * from jsonb_array_elements(p_filas) loop
    insert into public.articulos as a (
      codigo, nombre, tipo, unidad, categoria, familia, modelo, color, medida1, medida2,
      medida3, mano_obra_detalle, referencia, marca, m2, costo_proveedor, costo_unitario,
      precio_publico, mano_obra, stock_minimo, activo
    )
    values (
      r->>'codigo', r->>'nombre', coalesce(r->>'tipo', 'herraje'), coalesce(r->>'unidad', 'pieza'),
      nullif(btrim(r->>'categoria'), ''),
      nullif(btrim(r->>'familia'), ''), nullif(btrim(r->>'modelo'), ''),
      nullif(btrim(r->>'color'), ''), nullif(btrim(r->>'medida1'), ''),
      nullif(btrim(r->>'medida2'), ''), nullif(btrim(r->>'medida3'), ''),
      nullif(btrim(r->>'mano_obra_detalle'), ''), nullif(btrim(r->>'referencia'), ''),
      nullif(btrim(r->>'marca'), ''),
      (r->>'m2')::numeric, (r->>'costo_proveedor')::numeric, (r->>'costo_unitario')::numeric,
      (r->>'precio_publico')::numeric, (r->>'mano_obra')::numeric,
      coalesce((r->>'stock_minimo')::numeric, 0), coalesce((r->>'activo')::boolean, true)
    )
    on conflict (codigo) do update set
      -- Al actualizar, solo cambian las columnas que trae el archivo.
      nombre = excluded.nombre,
      tipo = case when r ? 'tipo' then excluded.tipo else a.tipo end,
      unidad = case when r ? 'unidad' then excluded.unidad else a.unidad end,
      categoria = case when r ? 'categoria' then excluded.categoria else a.categoria end,
      familia = case when r ? 'familia' then excluded.familia else a.familia end,
      modelo = case when r ? 'modelo' then excluded.modelo else a.modelo end,
      color = case when r ? 'color' then excluded.color else a.color end,
      medida1 = case when r ? 'medida1' then excluded.medida1 else a.medida1 end,
      medida2 = case when r ? 'medida2' then excluded.medida2 else a.medida2 end,
      medida3 = case when r ? 'medida3' then excluded.medida3 else a.medida3 end,
      mano_obra_detalle = case when r ? 'mano_obra_detalle' then excluded.mano_obra_detalle else a.mano_obra_detalle end,
      referencia = case when r ? 'referencia' then excluded.referencia else a.referencia end,
      marca = case when r ? 'marca' then excluded.marca else a.marca end,
      m2 = case when r ? 'm2' then excluded.m2 else a.m2 end,
      costo_proveedor = case when r ? 'costo_proveedor' then excluded.costo_proveedor else a.costo_proveedor end,
      costo_unitario = case when r ? 'costo_unitario' then excluded.costo_unitario else a.costo_unitario end,
      precio_publico = case when r ? 'precio_publico' then excluded.precio_publico else a.precio_publico end,
      mano_obra = case when r ? 'mano_obra' then excluded.mano_obra else a.mano_obra end,
      stock_minimo = case when r ? 'stock_minimo' then excluded.stock_minimo else a.stock_minimo end,
      activo = case when r ? 'activo' then excluded.activo else a.activo end
    returning a.id, (a.xmax = 0) into v_id, v_nuevo;

    if v_nuevo then n_nuevos := n_nuevos + 1; else n_actualizados := n_actualizados + 1; end if;

    v_stock := (r->>'stock_inicial')::numeric;
    if v_nuevo and coalesce(v_stock, 0) > 0 then
      insert into public.movimientos (articulo_id, tipo, cantidad) values (v_id, 'entrada', v_stock);
      n_entradas := n_entradas + 1;
    end if;
  end loop;

  return jsonb_build_object('nuevos', n_nuevos, 'actualizados', n_actualizados, 'entradas', n_entradas);
end
$$;

-- Fechas de movimientos confiables: registrado_en siempre es la hora del servidor
-- (no la manda el cliente) y la fecha del movimiento no puede ser futura.
-- Se permiten fechas pasadas para registrar tarde. 5 minutos de margen por relojes desfasados.
create function movimientos_fechas()
returns trigger
language plpgsql set search_path = '' as $$
begin
  new.registrado_en := now();
  if new.fecha > now() + interval '5 minutes' then
    raise exception 'La fecha del movimiento no puede ser futura'
      using errcode = '22023';
  end if;
  return new;
end
$$;

create trigger movimientos_fechas
  before insert on movimientos
  for each row execute function movimientos_fechas();
