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
    check (unidad in ('pieza','metro','caja','juego','rollo','kg','litro')),
  stock_minimo numeric not null default 0 check (stock_minimo >= 0),
  foto_path text,
  activo boolean not null default true
);

create table movimientos (
  id bigint generated always as identity primary key,
  articulo_id bigint not null references articulos(id),
  empleado_id bigint references empleados(id),
  tipo text not null check (tipo in ('entrada','salida','devolucion')),
  cantidad numeric not null check (cantidad > 0),
  fecha timestamptz not null default now(),
  registrado_en timestamptz not null default now(),
  creado_por uuid not null default auth.uid() references auth.users(id),
  estatus text not null default 'activo' check (estatus in ('activo','cancelado')),
  motivo_cancelacion text,
  cancelado_por uuid references auth.users(id),
  cancelado_en timestamptz,
  check (tipo = 'entrada' or empleado_id is not null),
  check (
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
