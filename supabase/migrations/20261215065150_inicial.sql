
  create table "public"."articulos" (
    "id" bigint generated always as identity not null,
    "codigo" text not null,
    "nombre" text not null,
    "tipo" text not null,
    "categoria" text,
    "unidad" text not null default 'pieza'::text,
    "stock_minimo" numeric not null default 0,
    "foto_path" text,
    "activo" boolean not null default true
      );


alter table "public"."articulos" enable row level security;


  create table "public"."empleados" (
    "id" bigint generated always as identity not null,
    "nombre" text not null,
    "activo" boolean not null default true
      );


alter table "public"."empleados" enable row level security;


  create table "public"."movimientos" (
    "id" bigint generated always as identity not null,
    "articulo_id" bigint not null,
    "empleado_id" bigint,
    "tipo" text not null,
    "cantidad" numeric not null,
    "fecha" timestamp with time zone not null default now(),
    "registrado_en" timestamp with time zone not null default now(),
    "creado_por" uuid not null default auth.uid(),
    "estatus" text not null default 'activo'::text,
    "motivo_cancelacion" text,
    "cancelado_por" uuid,
    "cancelado_en" timestamp with time zone
      );


alter table "public"."movimientos" enable row level security;


  create table "public"."perfiles" (
    "id" uuid not null,
    "rol" text not null default 'encargado'::text
      );


alter table "public"."perfiles" enable row level security;

CREATE UNIQUE INDEX articulos_codigo_key ON public.articulos USING btree (codigo);

CREATE UNIQUE INDEX articulos_pkey ON public.articulos USING btree (id);

CREATE INDEX articulos_tipo_idx ON public.articulos USING btree (tipo);

CREATE UNIQUE INDEX empleados_nombre_key ON public.empleados USING btree (nombre);

CREATE UNIQUE INDEX empleados_pkey ON public.empleados USING btree (id);

CREATE INDEX movimientos_articulo_id_idx ON public.movimientos USING btree (articulo_id);

CREATE INDEX movimientos_empleado_id_idx ON public.movimientos USING btree (empleado_id);

CREATE INDEX movimientos_fecha_idx ON public.movimientos USING btree (fecha);

CREATE UNIQUE INDEX movimientos_pkey ON public.movimientos USING btree (id);

CREATE UNIQUE INDEX perfiles_pkey ON public.perfiles USING btree (id);

alter table "public"."articulos" add constraint "articulos_pkey" PRIMARY KEY using index "articulos_pkey";

alter table "public"."empleados" add constraint "empleados_pkey" PRIMARY KEY using index "empleados_pkey";

alter table "public"."movimientos" add constraint "movimientos_pkey" PRIMARY KEY using index "movimientos_pkey";

alter table "public"."perfiles" add constraint "perfiles_pkey" PRIMARY KEY using index "perfiles_pkey";

alter table "public"."articulos" add constraint "articulos_codigo_check" CHECK (((codigo <> ''::text) AND (codigo = btrim(codigo)))) not valid;

alter table "public"."articulos" validate constraint "articulos_codigo_check";

alter table "public"."articulos" add constraint "articulos_codigo_key" UNIQUE using index "articulos_codigo_key";

alter table "public"."articulos" add constraint "articulos_stock_minimo_check" CHECK ((stock_minimo >= (0)::numeric)) not valid;

alter table "public"."articulos" validate constraint "articulos_stock_minimo_check";

alter table "public"."articulos" add constraint "articulos_tipo_check" CHECK ((tipo = ANY (ARRAY['herraje'::text, 'herramienta'::text]))) not valid;

alter table "public"."articulos" validate constraint "articulos_tipo_check";

alter table "public"."articulos" add constraint "articulos_unidad_check" CHECK ((unidad = ANY (ARRAY['pieza'::text, 'metro'::text, 'caja'::text, 'juego'::text, 'rollo'::text, 'kg'::text, 'litro'::text]))) not valid;

alter table "public"."articulos" validate constraint "articulos_unidad_check";

alter table "public"."empleados" add constraint "empleados_nombre_key" UNIQUE using index "empleados_nombre_key";

alter table "public"."movimientos" add constraint "movimientos_articulo_id_fkey" FOREIGN KEY (articulo_id) REFERENCES public.articulos(id) not valid;

alter table "public"."movimientos" validate constraint "movimientos_articulo_id_fkey";

alter table "public"."movimientos" add constraint "movimientos_cancelado_por_fkey" FOREIGN KEY (cancelado_por) REFERENCES auth.users(id) not valid;

alter table "public"."movimientos" validate constraint "movimientos_cancelado_por_fkey";

alter table "public"."movimientos" add constraint "movimientos_cantidad_check" CHECK ((cantidad > (0)::numeric)) not valid;

alter table "public"."movimientos" validate constraint "movimientos_cantidad_check";

alter table "public"."movimientos" add constraint "movimientos_check" CHECK (((tipo = 'entrada'::text) OR (empleado_id IS NOT NULL))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_check";

alter table "public"."movimientos" add constraint "movimientos_check1" CHECK ((((estatus = 'activo'::text) AND (motivo_cancelacion IS NULL) AND (cancelado_por IS NULL) AND (cancelado_en IS NULL)) OR ((estatus = 'cancelado'::text) AND (motivo_cancelacion IS NOT NULL) AND (cancelado_por IS NOT NULL) AND (cancelado_en IS NOT NULL)))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_check1";

alter table "public"."movimientos" add constraint "movimientos_creado_por_fkey" FOREIGN KEY (creado_por) REFERENCES auth.users(id) not valid;

alter table "public"."movimientos" validate constraint "movimientos_creado_por_fkey";

alter table "public"."movimientos" add constraint "movimientos_empleado_id_fkey" FOREIGN KEY (empleado_id) REFERENCES public.empleados(id) not valid;

alter table "public"."movimientos" validate constraint "movimientos_empleado_id_fkey";

alter table "public"."movimientos" add constraint "movimientos_estatus_check" CHECK ((estatus = ANY (ARRAY['activo'::text, 'cancelado'::text]))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_estatus_check";

alter table "public"."movimientos" add constraint "movimientos_tipo_check" CHECK ((tipo = ANY (ARRAY['entrada'::text, 'salida'::text, 'devolucion'::text]))) not valid;

alter table "public"."movimientos" validate constraint "movimientos_tipo_check";

alter table "public"."perfiles" add constraint "perfiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE not valid;

alter table "public"."perfiles" validate constraint "perfiles_id_fkey";

alter table "public"."perfiles" add constraint "perfiles_rol_check" CHECK ((rol = ANY (ARRAY['admin'::text, 'encargado'::text]))) not valid;

alter table "public"."perfiles" validate constraint "perfiles_rol_check";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.cancelar_movimiento(p_id bigint, p_motivo text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.consumo_periodo(desde date, hasta date)
 RETURNS TABLE(empleado text, codigo text, articulo text, tipo text, unidad text, total numeric)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.crear_perfil()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.perfiles (id) values (new.id);
  return new;
end
$function$
;

CREATE OR REPLACE FUNCTION public.es_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin'
  )
$function$
;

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


grant delete on table "public"."articulos" to "authenticated";

grant insert on table "public"."articulos" to "authenticated";

grant references on table "public"."articulos" to "authenticated";

grant select on table "public"."articulos" to "authenticated";

grant trigger on table "public"."articulos" to "authenticated";

grant update on table "public"."articulos" to "authenticated";

grant delete on table "public"."articulos" to "service_role";

grant insert on table "public"."articulos" to "service_role";

grant references on table "public"."articulos" to "service_role";

grant select on table "public"."articulos" to "service_role";

grant trigger on table "public"."articulos" to "service_role";

grant truncate on table "public"."articulos" to "service_role";

grant update on table "public"."articulos" to "service_role";

grant delete on table "public"."empleados" to "authenticated";

grant insert on table "public"."empleados" to "authenticated";

grant references on table "public"."empleados" to "authenticated";

grant select on table "public"."empleados" to "authenticated";

grant trigger on table "public"."empleados" to "authenticated";

grant update on table "public"."empleados" to "authenticated";

grant delete on table "public"."empleados" to "service_role";

grant insert on table "public"."empleados" to "service_role";

grant references on table "public"."empleados" to "service_role";

grant select on table "public"."empleados" to "service_role";

grant trigger on table "public"."empleados" to "service_role";

grant truncate on table "public"."empleados" to "service_role";

grant update on table "public"."empleados" to "service_role";

grant insert on table "public"."movimientos" to "authenticated";

grant references on table "public"."movimientos" to "authenticated";

grant select on table "public"."movimientos" to "authenticated";

grant trigger on table "public"."movimientos" to "authenticated";

grant delete on table "public"."movimientos" to "service_role";

grant insert on table "public"."movimientos" to "service_role";

grant references on table "public"."movimientos" to "service_role";

grant select on table "public"."movimientos" to "service_role";

grant trigger on table "public"."movimientos" to "service_role";

grant truncate on table "public"."movimientos" to "service_role";

grant update on table "public"."movimientos" to "service_role";

grant references on table "public"."perfiles" to "authenticated";

grant select on table "public"."perfiles" to "authenticated";

grant trigger on table "public"."perfiles" to "authenticated";

grant delete on table "public"."perfiles" to "service_role";

grant insert on table "public"."perfiles" to "service_role";

grant references on table "public"."perfiles" to "service_role";

grant select on table "public"."perfiles" to "service_role";

grant trigger on table "public"."perfiles" to "service_role";

grant truncate on table "public"."perfiles" to "service_role";

grant update on table "public"."perfiles" to "service_role";


  create policy "admin escribe"
  on "public"."articulos"
  as permissive
  for all
  to authenticated
using (( SELECT public.es_admin() AS es_admin))
with check (( SELECT public.es_admin() AS es_admin));



  create policy "leer"
  on "public"."articulos"
  as permissive
  for select
  to authenticated
using (true);



  create policy "admin escribe"
  on "public"."empleados"
  as permissive
  for all
  to authenticated
using (( SELECT public.es_admin() AS es_admin))
with check (( SELECT public.es_admin() AS es_admin));



  create policy "leer"
  on "public"."empleados"
  as permissive
  for select
  to authenticated
using (true);



  create policy "leer"
  on "public"."movimientos"
  as permissive
  for select
  to authenticated
using (true);



  create policy "registrar"
  on "public"."movimientos"
  as permissive
  for insert
  to authenticated
with check (((creado_por = ( SELECT auth.uid() AS uid)) AND (estatus = 'activo'::text)));



  create policy "ver perfiles"
  on "public"."perfiles"
  as permissive
  for select
  to authenticated
using (((id = ( SELECT auth.uid() AS uid)) OR ( SELECT public.es_admin() AS es_admin)));


CREATE TRIGGER al_crear_usuario AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.crear_perfil();


  create policy "admin borra fotos"
  on "storage"."objects"
  as permissive
  for delete
  to authenticated
using (((bucket_id = 'articulos'::text) AND ( SELECT public.es_admin() AS es_admin)));



  create policy "admin cambia fotos"
  on "storage"."objects"
  as permissive
  for update
  to authenticated
using (((bucket_id = 'articulos'::text) AND ( SELECT public.es_admin() AS es_admin)));



  create policy "admin sube fotos"
  on "storage"."objects"
  as permissive
  for insert
  to authenticated
with check (((bucket_id = 'articulos'::text) AND ( SELECT public.es_admin() AS es_admin)));



  create policy "leer fotos"
  on "storage"."objects"
  as permissive
  for select
  to authenticated
using ((bucket_id = 'articulos'::text));





-- ===== Agregado a mano: supabase db diff no captura los revokes =====

-- Supabase da por defecto todos los privilegios a anon y authenticated sobre lo
-- que se crea en public. Aquí los recortamos (defensa en profundidad además de RLS).

-- Nadie sin sesión toca nada.
revoke all on perfiles, empleados, articulos, movimientos from anon;
revoke all on existencias, alertas_stock, herramientas_prestadas from anon;

-- TRUNCATE no pasa por RLS: se quita siempre.
revoke truncate on perfiles, empleados, articulos, movimientos from authenticated;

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

