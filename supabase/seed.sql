-- Datos de ejemplo solo para desarrollo local (supabase db reset).

-- Usuario admin local: admin@local.test / admin1234
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'admin@local.test',
  extensions.crypt('admin1234', extensions.gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}', '{}',
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  'email',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"admin@local.test","email_verified":true}',
  now(), now(), now()
);

-- El trigger le creó perfil 'encargado'; lo subimos a admin.
update perfiles set rol = 'admin' where id = '11111111-1111-1111-1111-111111111111';

insert into empleados (nombre) values ('Juan Pérez'), ('María López'), ('Carlos Ramírez');

insert into articulos (codigo, nombre, tipo, categoria, unidad, stock_minimo) values
  ('BIS-001', 'Bisagra para cancel',        'herraje',     'Bisagras',  'pieza', 20),
  ('JAL-010', 'Jaladera de acero 30 cm',    'herraje',     'Jaladeras', 'pieza', 10),
  ('SIL-100', 'Silicón transparente',       'herraje',     'Selladores','pieza', 12),
  ('VIN-005', 'Vinil para ventana',         'herraje',     'Empaques',  'metro', 50),
  ('TAL-001', 'Taladro percutor',           'herramienta', 'Eléctricas','pieza', 0),
  ('COR-002', 'Cortador de vidrio',         'herramienta', 'Manuales',  'pieza', 0),
  ('REM-003', 'Remachadora',                'herramienta', 'Manuales',  'pieza', 0);

-- Movimientos de ejemplo registrados por el admin local.
insert into movimientos (articulo_id, empleado_id, tipo, cantidad, creado_por)
select a.id, e.id, v.tipo, v.cantidad, '11111111-1111-1111-1111-111111111111'
from (values
  ( 1, 'BIS-001', null,             'entrada',    100),
  ( 2, 'JAL-010', null,             'entrada',     15),
  ( 3, 'SIL-100', null,             'entrada',     24),
  ( 4, 'VIN-005', null,             'entrada',    200),
  ( 5, 'TAL-001', null,             'entrada',      2),
  ( 6, 'COR-002', null,             'entrada',      3),
  ( 7, 'REM-003', null,             'entrada',      2),
  ( 8, 'BIS-001', 'Juan Pérez',     'salida',      12),
  ( 9, 'JAL-010', 'María López',    'salida',       8),
  (10, 'TAL-001', 'Carlos Ramírez', 'salida',       1),
  (11, 'COR-002', 'Juan Pérez',     'salida',       1),
  (12, 'COR-002', 'Juan Pérez',     'devolucion',   1)
) as v(n, codigo, empleado, tipo, cantidad)
join articulos a on a.codigo = v.codigo
left join empleados e on e.nombre = v.empleado
order by v.n;
