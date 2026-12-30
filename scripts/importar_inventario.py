"""Importa inventario_limpio.xlsx a la base de datos LOCAL de Supabase.

Borra los datos de prueba (artículos, empleados, clientes, obras y movimientos)
y carga los artículos y empleados del Excel. Si stock_inicial tiene valor,
registra una entrada por esa cantidad.

Uso (con Supabase local encendido):
    python3 scripts/importar_inventario.py inventario_limpio.xlsx
Requiere: pip install openpyxl
"""
import subprocess, sys
from openpyxl import load_workbook

CONTENEDOR = 'supabase_db_vidrios-y-aluminios'

def q(v):
    if v is None or str(v).strip() == '': return 'null'
    return "'" + str(v).strip().replace("'", "''") + "'"

def filas(ws):
    it = ws.iter_rows(values_only=True)
    cab = [str(c).strip() if c else '' for c in next(it)]
    for f in it:
        d = dict(zip(cab, f))
        if any(v not in (None, '') for v in d.values()): yield d

wb = load_workbook(sys.argv[1] if len(sys.argv) > 1 else 'inventario_limpio.xlsx', read_only=True)
sql = ['begin;',
       'truncate public.movimientos, public.obras, public.clientes, public.articulos, public.empleados cascade;',
       'alter sequence public.obras_codigo_seq restart;']
for d in filas(wb['empleados']):
    activo = str(d.get('activo') or 'sí').strip().lower() != 'no'
    sql.append(f"insert into public.empleados (nombre, activo) values ({q(d['nombre'])}, {activo});")
entradas = 0
COLUMNAS = ['codigo', 'nombre', 'tipo', 'categoria', 'familia', 'modelo', 'color', 'marca', 'medida1',
            'medida2', 'medida3', 'm2', 'unidad', 'costo_proveedor', 'costo_unitario',
            'precio_publico', 'mano_obra', 'mano_obra_detalle', 'referencia']
for d in filas(wb['articulos']):
    activo = str(d.get('activo') or 'sí').strip().lower() != 'no'
    sql.append(f"insert into public.articulos ({', '.join(COLUMNAS)}, stock_minimo, activo) values ("
               + ', '.join(q(d.get(c)) for c in COLUMNAS)
               + f", coalesce({q(d.get('stock_minimo'))}::numeric, 0), {activo});")
    if d.get('stock_inicial') not in (None, '') and float(d['stock_inicial']) > 0:
        entradas += 1
        sql.append("insert into public.movimientos (articulo_id, tipo, cantidad, creado_por) select id, 'entrada', "
                   f"{float(d['stock_inicial'])}, (select id from auth.users order by created_at limit 1) "
                   f"from public.articulos where codigo = {q(d['codigo'])};")
sql.append('commit;')
sql.append("select (select count(*) from public.articulos) as articulos, (select count(*) from public.empleados) as empleados, "
           "(select count(*) from public.movimientos) as entradas;")
r = subprocess.run(['docker', 'exec', '-i', CONTENEDOR, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q'],
                   input='\n'.join(sql), text=True, capture_output=True)
print(r.stdout or r.stderr)
sys.exit(r.returncode)
