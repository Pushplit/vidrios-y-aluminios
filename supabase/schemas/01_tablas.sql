create table perfiles (
  id uuid primary key references auth.users on delete cascade,
  rol text not null default 'encargado' check (rol in ('admin','encargado'))
);

create table empleados (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  activo boolean not null default true
);

create table articulos (
  id bigint generated always as identity primary key,
  codigo text not null unique check (codigo <> '' and codigo = btrim(codigo)),
  nombre text not null,
  tipo text not null check (tipo in ('herraje','herramienta')),
  categoria text,
  unidad text not null default 'pieza'
    check (unidad in ('pieza','metro','par','caja','juego','rollo','kg','litro')),
  stock_minimo numeric not null default 0 check (stock_minimo >= 0),
  foto_path text,
  activo boolean not null default true
);

create table clientes (
  id bigint generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  telefono text,
  notas text,
  activo boolean not null default true
);

-- Trabajo concreto (instalación, remodelación...), con o sin cliente.
-- Permite rastrear en qué obra se usó cada herraje.
create sequence obras_codigo_seq;

create table obras (
  id bigint generated always as identity primary key,
  codigo text not null unique
    default 'OB-' || lpad(nextval('obras_codigo_seq')::text, 4, '0')
    check (codigo <> '' and codigo = btrim(codigo)),
  cliente_id bigint references clientes(id),
  nombre text not null check (btrim(nombre) <> ''),
  direccion text,
  estatus text not null default 'abierta' check (estatus in ('abierta','cerrada')),
  creada_en timestamptz not null default now()
);

create table movimientos (
  id bigint generated always as identity primary key,
  articulo_id bigint not null references articulos(id),
  empleado_id bigint references empleados(id),
  obra_id bigint references obras(id),
  tipo text not null check (tipo in ('entrada','salida','devolucion')),
  cantidad numeric not null check (cantidad > 0),
  fecha timestamptz not null default now(),
  registrado_en timestamptz not null default now(),
  creado_por uuid not null default auth.uid() references auth.users(id),
  estatus text not null default 'activo' check (estatus in ('activo','cancelado')),
  motivo_cancelacion text,
  cancelado_por uuid references auth.users(id),
  cancelado_en timestamptz,
  constraint movimientos_empleado_requerido
    check (tipo = 'entrada' or empleado_id is not null),
  constraint movimientos_obra_solo_en_salidas
    check (tipo <> 'entrada' or obra_id is null),
  constraint movimientos_cancelacion_coherente check (
    (estatus = 'activo'
      and motivo_cancelacion is null and cancelado_por is null and cancelado_en is null)
    or
    (estatus = 'cancelado'
      and motivo_cancelacion is not null and cancelado_por is not null and cancelado_en is not null)
  )
);

create index on movimientos (articulo_id);
create index on movimientos (empleado_id);
create index on movimientos (fecha);
create index on articulos (tipo);
create index on movimientos (obra_id);
create index on obras (cliente_id);
