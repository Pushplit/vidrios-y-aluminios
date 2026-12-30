-- Supabase da por defecto todos los privilegios a anon y authenticated sobre lo
-- que se crea en public. Aquí los recortamos (defensa en profundidad además de RLS).

-- Nadie sin sesión toca nada.
revoke all on perfiles, empleados, articulos, movimientos, clientes, obras from anon;
revoke all on existencias, alertas_stock, herramientas_prestadas, consumo_obras from anon;

-- TRUNCATE no pasa por RLS: se quita siempre.
revoke truncate on perfiles, empleados, articulos, movimientos, clientes, obras from authenticated;
revoke delete on clientes, obras from authenticated;

-- Movimientos y perfiles no se editan ni se borran desde la app.
revoke update, delete on movimientos from authenticated;
revoke insert, update, delete on perfiles from authenticated;

-- Funciones: solo usuarios con sesión.
revoke execute on function es_admin() from public, anon;
revoke execute on function consumo_periodo(date, date) from public, anon;
revoke execute on function cancelar_movimiento(bigint, text) from public, anon;
revoke execute on function importar_articulos(jsonb) from public, anon;
grant execute on function es_admin() to authenticated;
grant execute on function consumo_periodo(date, date) to authenticated;
grant execute on function cancelar_movimiento(bigint, text) to authenticated;
grant execute on function importar_articulos(jsonb) to authenticated;

-- La función del trigger no se llama directamente.
revoke execute on function crear_perfil() from public, anon, authenticated;

-- El código automático de obras usa esta secuencia al insertar.
revoke all on sequence obras_codigo_seq from anon;

-- Función del trigger de fechas de movimientos: tampoco se llama directamente.
revoke execute on function movimientos_fechas() from public, anon, authenticated;
