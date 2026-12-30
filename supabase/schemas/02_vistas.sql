-- ⚠ AL GENERAR MIGRACIONES (supabase db diff):
-- La herramienta de diff NO conserva `security_invoker = true`. Siempre propone
-- borrar y recrear estas vistas sin esa opción, aunque no hayan cambiado.
--   • Si no cambiaste ninguna vista: borra esos drop/create de la migración nueva.
--   • Si sí cambiaste alguna: agrega al final de la migración
--       alter view public.<vista> set (security_invoker = true);
--     y vuelve a aplicar los revoke de 05_permisos.sql.
-- Sin security_invoker, la vista se salta RLS.

create view existencias with (security_invoker = true) as
select a.id, a.codigo, a.nombre, a.tipo, a.categoria, a.unidad, a.stock_minimo, a.activo,
  coalesce(sum(case m.tipo when 'salida' then -m.cantidad else m.cantidad end), 0) as stock,
  a.medida1, a.medida2, a.medida3, a.marca
from articulos a
left join movimientos m on m.articulo_id = a.id and m.estatus = 'activo'
group by a.id;

-- Artículos activos en o por debajo del mínimo, o con stock negativo
-- (salió más de lo que había registrado: hay que revisar entradas).
create view alertas_stock with (security_invoker = true) as
select * from existencias
where activo and (stock < 0 or (stock_minimo > 0 and stock <= stock_minimo));

-- Herramientas que cada empleado tiene en su poder ahora mismo.
create view herramientas_prestadas with (security_invoker = true) as
select e.id as empleado_id, e.nombre as empleado,
  a.id as articulo_id, a.codigo, a.nombre as articulo, a.unidad,
  sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) as cantidad,
  max(m.fecha) filter (where m.tipo = 'salida') as ultima_salida,
  a.medida1, a.medida2, a.medida3, a.marca
from movimientos m
join empleados e on e.id = m.empleado_id
join articulos a on a.id = m.articulo_id
where a.tipo = 'herramienta'
  and m.tipo in ('salida','devolucion')
  and m.estatus = 'activo'
group by e.id, e.nombre, a.id, a.codigo, a.nombre, a.unidad
having sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) > 0;

-- Consumo neto (salidas - devoluciones) por obra y artículo.
create view consumo_obras with (security_invoker = true) as
select o.id as obra_id, o.codigo as obra_codigo, o.nombre as obra, o.estatus as obra_estatus,
  c.id as cliente_id, c.nombre as cliente,
  a.id as articulo_id, a.codigo, a.nombre as articulo, a.tipo, a.unidad,
  sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) as total,
  a.medida1, a.medida2, a.medida3, a.marca
from movimientos m
join obras o on o.id = m.obra_id
left join clientes c on c.id = o.cliente_id
join articulos a on a.id = m.articulo_id
where m.estatus = 'activo'
  and m.tipo in ('salida','devolucion')
group by o.id, o.codigo, o.nombre, o.estatus, c.id, c.nombre, a.id, a.codigo, a.nombre, a.tipo, a.unidad;
