create view existencias with (security_invoker = true) as
select a.id, a.codigo, a.nombre, a.tipo, a.categoria, a.unidad, a.stock_minimo, a.activo,
  coalesce(sum(case m.tipo when 'salida' then -m.cantidad else m.cantidad end), 0) as stock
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
  max(m.fecha) filter (where m.tipo = 'salida') as ultima_salida
from movimientos m
join empleados e on e.id = m.empleado_id
join articulos a on a.id = m.articulo_id
where a.tipo = 'herramienta'
  and m.tipo in ('salida','devolucion')
  and m.estatus = 'activo'
group by e.id, e.nombre, a.id, a.codigo, a.nombre, a.unidad
having sum(case m.tipo when 'salida' then m.cantidad else -m.cantidad end) > 0;
