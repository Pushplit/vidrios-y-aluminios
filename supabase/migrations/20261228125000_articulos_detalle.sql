-- Columnas descriptivas y de precio del catálogo real (todas opcionales).
alter table public.articulos
  add column familia text,
  add column modelo text,
  add column color text,
  add column medida1 text,
  add column medida2 text,
  add column medida3 text,
  add column m2 numeric check (m2 >= 0),
  add column costo_proveedor numeric check (costo_proveedor >= 0),
  add column costo_unitario numeric check (costo_unitario >= 0),
  add column precio_publico numeric check (precio_publico >= 0),
  add column mano_obra numeric check (mano_obra >= 0),
  add column mano_obra_detalle text,
  add column referencia text;
