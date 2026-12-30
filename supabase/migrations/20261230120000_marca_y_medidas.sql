-- Marca del artículo y regla de repetidos: nombre + medidas + marca.
alter table public.articulos add column marca text
  check (marca is null or (marca <> '' and marca = btrim(marca) and marca !~ '\s{2,}'));

drop index public.articulos_nombre_unico;
create unique index articulos_identidad_unica on public.articulos (
  lower(nombre), lower(coalesce(medida1, '')), lower(coalesce(medida2, '')),
  lower(coalesce(medida3, '')), lower(coalesce(marca, ''))
);

-- Las vistas exponen medidas y marca (columnas nuevas al final; conservan security_invoker y permisos).
create or replace view public.existencias with (security_invoker = true) as
select a.id, a.codigo, a.nombre, a.tipo, a.categoria, a.unidad, a.stock_minimo, a.activo,
  coalesce(sum(case m.tipo when 'salida' then -m.cantidad else m.cantidad end), 0) as stock,
  a.medida1, a.medida2, a.medida3, a.marca
from public.articulos a
left join public.movimientos m on m.articulo_id = a.id and m.estatus = 'activo'
group by a.id;

create or replace view public.alertas_stock with (security_invoker = true) as
select * from public.existencias
where activo and (stock < 0 or (stock_minimo > 0 and stock <= stock_minimo));

create or replace view public.herramientas_prestadas with (security_invoker = true) as
select e.id as empleado_id, e.nombre as empleado,
  a.id as articulo_id, a.codigo, a.nombre as articulo, a.unidad,
  sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) as cantidad,
  max(m.fecha) filter (where m.tipo = 'salida') as ultima_salida,
  a.medida1, a.medida2, a.medida3, a.marca
from public.movimientos m
join public.empleados e on e.id = m.empleado_id
join public.articulos a on a.id = m.articulo_id
where a.tipo = 'herramienta'
  and m.tipo in ('salida','devolucion')
  and m.estatus = 'activo'
group by e.id, e.nombre, a.id, a.codigo, a.nombre, a.unidad
having sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) > 0;

create or replace view public.consumo_obras with (security_invoker = true) as
select o.id as obra_id, o.codigo as obra_codigo, o.nombre as obra, o.estatus as obra_estatus,
  c.id as cliente_id, c.nombre as cliente,
  a.id as articulo_id, a.codigo, a.nombre as articulo, a.tipo, a.unidad,
  sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) as total,
  a.medida1, a.medida2, a.medida3, a.marca
from public.movimientos m
join public.obras o on o.id = m.obra_id
left join public.clientes c on c.id = o.cliente_id
join public.articulos a on a.id = m.articulo_id
where m.estatus = 'activo'
  and m.tipo in ('salida','devolucion')
group by o.id, o.codigo, o.nombre, o.estatus, c.id, c.nombre, a.id, a.codigo, a.nombre, a.tipo, a.unidad;

-- Importa artículos en bloque (todo o nada). Si el código ya existe, lo actualiza;
-- si es nuevo y trae stock_inicial > 0, registra una entrada por esa cantidad.
-- security invoker: aplican las políticas (solo admin escribe artículos).
create or replace function public.importar_articulos(p_filas jsonb)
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
