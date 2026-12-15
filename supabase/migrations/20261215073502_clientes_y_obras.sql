create sequence "public"."obras_codigo_seq";

alter table "public"."movimientos" drop constraint "movimientos_check";

alter table "public"."movimientos" drop constraint "movimientos_check1";

drop view if exists "public"."alertas_stock";

drop view if exists "public"."existencias";

drop view if exists "public"."herramientas_prestadas";


  create table "public"."clientes" (
    "id" bigint generated always as identity not null,
    "nombre" text not null,
    "telefono" text,
    "notas" text,
    "activo" boolean not null default true
      );


alter table "public"."clientes" enable row level security;


  create table "public"."obras" (
    "id" bigint generated always as identity not null,
    "codigo" text not null default ('OB-'::text || lpad((nextval('public.obras_codigo_seq'::regclass))::text, 4, '0'::text)),
    "cliente_id" bigint,
    "nombre" text not null,
    "direccion" text,
    "estatus" text not null default 'abierta'::text,
    "creada_en" timestamp with time zone not null default now()
      );


alter table "public"."obras" enable row level security;

alter table "public"."movimientos" add column "obra_id" bigint;

CREATE UNIQUE INDEX clientes_pkey ON public.clientes USING btree (id);

CREATE INDEX movimientos_obra_id_idx ON public.movimientos USING btree (obra_id);

CREATE INDEX obras_cliente_id_idx ON public.obras USING btree (cliente_id);

CREATE UNIQUE INDEX obras_codigo_key ON public.obras USING btree (codigo);

CREATE UNIQUE INDEX obras_pkey ON public.obras USING btree (id);

alter table "public"."clientes" add constraint "clientes_pkey" PRIMARY KEY using index "clientes_pkey";

alter table "public"."obras" add constraint "obras_pkey" PRIMARY KEY using index "obras_pkey";

alter table "public"."clientes" add constraint "clientes_nombre_check" CHECK ((btrim(nombre) <> ''::text)) not valid;

alter table "public"."clientes" validate constraint "clientes_nombre_check";

alter table "public"."movimientos" add constraint "movimientos_cancelacion_coherente" CHECK ((((estatus = 'activo'::text) AND (motivo_cancelacion IS NULL) AND (cancelado_por IS NULL) AND (cancelado_en IS NULL)) OR ((estatus = 'cancelado'::text) AND (motivo_cancelacion IS NOT NULL) AND (cancelado_por IS NOT NULL) AND (cancelado_en IS NOT NULL)))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_cancelacion_coherente";

alter table "public"."movimientos" add constraint "movimientos_empleado_requerido" CHECK (((tipo = 'entrada'::text) OR (empleado_id IS NOT NULL))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_empleado_requerido";

alter table "public"."movimientos" add constraint "movimientos_obra_id_fkey" FOREIGN KEY (obra_id) REFERENCES public.obras(id) not valid;

alter table "public"."movimientos" validate constraint "movimientos_obra_id_fkey";

alter table "public"."movimientos" add constraint "movimientos_obra_solo_en_salidas" CHECK (((tipo <> 'entrada'::text) OR (obra_id IS NULL))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_obra_solo_en_salidas";

alter table "public"."obras" add constraint "obras_cliente_id_fkey" FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) not valid;

alter table "public"."obras" validate constraint "obras_cliente_id_fkey";

alter table "public"."obras" add constraint "obras_codigo_check" CHECK (((codigo <> ''::text) AND (codigo = btrim(codigo)))) not valid;

alter table "public"."obras" validate constraint "obras_codigo_check";

alter table "public"."obras" add constraint "obras_codigo_key" UNIQUE using index "obras_codigo_key";

alter table "public"."obras" add constraint "obras_estatus_check" CHECK ((estatus = ANY (ARRAY['abierta'::text, 'cerrada'::text]))) not valid;

alter table "public"."obras" validate constraint "obras_estatus_check";

alter table "public"."obras" add constraint "obras_nombre_check" CHECK ((btrim(nombre) <> ''::text)) not valid;

alter table "public"."obras" validate constraint "obras_nombre_check";

create or replace view "public"."consumo_obras" as  SELECT o.id AS obra_id,
    o.codigo AS obra_codigo,
    o.nombre AS obra,
    o.estatus AS obra_estatus,
    c.id AS cliente_id,
    c.nombre AS cliente,
    a.id AS articulo_id,
    a.codigo,
    a.nombre AS articulo,
    a.tipo,
    a.unidad,
    sum(
        CASE m.tipo
            WHEN 'salida'::text THEN m.cantidad
            ELSE (- m.cantidad)
        END) AS total
   FROM (((public.movimientos m
     JOIN public.obras o ON ((o.id = m.obra_id)))
     LEFT JOIN public.clientes c ON ((c.id = o.cliente_id)))
     JOIN public.articulos a ON ((a.id = m.articulo_id)))
  WHERE ((m.estatus = 'activo'::text) AND (m.tipo = ANY (ARRAY['salida'::text, 'devolucion'::text])))
  GROUP BY o.id, o.codigo, o.nombre, o.estatus, c.id, c.nombre, a.id, a.codigo, a.nombre, a.tipo, a.unidad;


create or replace view "public"."existencias" as  SELECT a.id,
    a.codigo,
    a.nombre,
    a.tipo,
    a.categoria,
    a.unidad,
    a.stock_minimo,
    a.activo,
    COALESCE(sum(
        CASE m.tipo
            WHEN 'salida'::text THEN (- m.cantidad)
            ELSE m.cantidad
        END), (0)::numeric) AS stock
   FROM (public.articulos a
     LEFT JOIN public.movimientos m ON (((m.articulo_id = a.id) AND (m.estatus = 'activo'::text))))
  GROUP BY a.id;


create or replace view "public"."herramientas_prestadas" as  SELECT e.id AS empleado_id,
    e.nombre AS empleado,
    a.id AS articulo_id,
    a.codigo,
    a.nombre AS articulo,
    a.unidad,
    sum(
        CASE m.tipo
            WHEN 'salida'::text THEN m.cantidad
            ELSE (- m.cantidad)
        END) AS cantidad,
    max(m.fecha) FILTER (WHERE (m.tipo = 'salida'::text)) AS ultima_salida
   FROM ((public.movimientos m
     JOIN public.empleados e ON ((e.id = m.empleado_id)))
     JOIN public.articulos a ON ((a.id = m.articulo_id)))
  WHERE ((a.tipo = 'herramienta'::text) AND (m.tipo = ANY (ARRAY['salida'::text, 'devolucion'::text])) AND (m.estatus = 'activo'::text))
  GROUP BY e.id, e.nombre, a.id, a.codigo, a.nombre, a.unidad
 HAVING (sum(
        CASE m.tipo
            WHEN 'salida'::text THEN m.cantidad
            ELSE (- m.cantidad)
        END) > (0)::numeric);


create or replace view "public"."alertas_stock" as  SELECT id,
    codigo,
    nombre,
    tipo,
    categoria,
    unidad,
    stock_minimo,
    activo,
    stock
   FROM public.existencias
  WHERE (activo AND ((stock < (0)::numeric) OR ((stock_minimo > (0)::numeric) AND (stock <= stock_minimo))));


grant insert on table "public"."clientes" to "authenticated";

grant references on table "public"."clientes" to "authenticated";

grant select on table "public"."clientes" to "authenticated";

grant trigger on table "public"."clientes" to "authenticated";

grant update on table "public"."clientes" to "authenticated";

grant delete on table "public"."clientes" to "service_role";

grant insert on table "public"."clientes" to "service_role";

grant references on table "public"."clientes" to "service_role";

grant select on table "public"."clientes" to "service_role";

grant trigger on table "public"."clientes" to "service_role";

grant truncate on table "public"."clientes" to "service_role";

grant update on table "public"."clientes" to "service_role";

grant insert on table "public"."obras" to "authenticated";

grant references on table "public"."obras" to "authenticated";

grant select on table "public"."obras" to "authenticated";

grant trigger on table "public"."obras" to "authenticated";

grant update on table "public"."obras" to "authenticated";

grant delete on table "public"."obras" to "service_role";

grant insert on table "public"."obras" to "service_role";

grant references on table "public"."obras" to "service_role";

grant select on table "public"."obras" to "service_role";

grant trigger on table "public"."obras" to "service_role";

grant truncate on table "public"."obras" to "service_role";

grant update on table "public"."obras" to "service_role";


  create policy "crear"
  on "public"."clientes"
  as permissive
  for insert
  to authenticated
with check (true);



  create policy "editar"
  on "public"."clientes"
  as permissive
  for update
  to authenticated
using (true)
with check (true);



  create policy "leer"
  on "public"."clientes"
  as permissive
  for select
  to authenticated
using (true);



  create policy "crear"
  on "public"."obras"
  as permissive
  for insert
  to authenticated
with check (true);



  create policy "editar"
  on "public"."obras"
  as permissive
  for update
  to authenticated
using (true)
with check (true);



  create policy "leer"
  on "public"."obras"
  as permissive
  for select
  to authenticated
using (true);





-- ===== Agregado a mano: supabase db diff no captura security_invoker ni los revokes =====

-- Las vistas consultan con los permisos de quien las lee (respetan RLS).
alter view public.existencias set (security_invoker = true);
alter view public.alertas_stock set (security_invoker = true);
alter view public.herramientas_prestadas set (security_invoker = true);
alter view public.consumo_obras set (security_invoker = true);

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
grant execute on function es_admin() to authenticated;
grant execute on function consumo_periodo(date, date) to authenticated;
grant execute on function cancelar_movimiento(bigint, text) to authenticated;

-- La función del trigger no se llama directamente.
revoke execute on function crear_perfil() from public, anon, authenticated;

-- El código automático de obras usa esta secuencia al insertar.
revoke all on sequence obras_codigo_seq from anon;
