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
  -- Sin espacios al inicio/fin ni dobles. Nombre + medidas + marca no se repiten (índice abajo).
  nombre text not null
    check (nombre <> '' and nombre = btrim(nombre) and nombre !~ '\s{2,}'),
  tipo text not null check (tipo in ('herraje','herramienta')),
  categoria text,
  unidad text not null default 'pieza'
    check (unidad in ('pieza','metro','par','caja','juego','rollo','kg','litro')),
  stock_minimo numeric not null default 0 check (stock_minimo >= 0),
  -- Datos descriptivos y de precio (todos opcionales).
  familia text,
  modelo text,             -- en el Excel: TIPO (puerta, liso, otoño...)
  color text,
  marca text
    check (marca is null or (marca <> '' and marca = btrim(marca) and marca !~ '\s{2,}')),
  medida1 text,            -- texto: hay medidas como 3/4
  medida2 text,
  medida3 text,
  m2 numeric check (m2 >= 0),
  costo_proveedor numeric check (costo_proveedor >= 0),
  costo_unitario numeric check (costo_unitario >= 0),
  precio_publico numeric check (precio_publico >= 0),
  mano_obra numeric check (mano_obra >= 0),
  mano_obra_detalle text,
  referencia text,         -- enlace o proveedor de consulta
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
-- El mismo herraje puede repetirse si cambia la medida o la marca (sin distinguir mayúsculas).
create unique index articulos_identidad_unica on articulos (
  lower(nombre), lower(coalesce(medida1, '')), lower(coalesce(medida2, '')),
  lower(coalesce(medida3, '')), lower(coalesce(marca, ''))
);
create index on movimientos (obra_id);
create index on obras (cliente_id);
