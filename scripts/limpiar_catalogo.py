"""Convierte el Excel original del cliente en inventario_limpio.xlsx,
con el formato que espera scripts/importar_inventario.py.

- REGISTRO → artículos tipo 'herraje' con categoría, familia, modelo (TIPO), color,
  medidas, m², costos, mano de obra y referencia (Columna4).
- HERRAMIENTAS → artículos tipo 'herramienta' con códigos HT-001, HT-002...;
  costo_unitario = promedio de proveedores, precio_publico = PRECIO AL CLIENTE,
  referencia = LIGA DE CONSULTA. Los precios por proveedor no se guardan.
- Los #REF! y los costos en 0 quedan vacíos.
- Quita espacios extra de nombres y códigos, descarta las notas finales
  (filas sin código) y renombra códigos repetidos con sufijo -2, -3...
- Todo lo que cambió o hay que revisar queda en la hoja 'revisar'.

Uso:
    python3 scripts/limpiar_catalogo.py "BASE DATOS_PRODUCTOS Y CODIGOS PARA INVENTARIO.xlsx" inventario_limpio.xlsx
Requiere: pip install openpyxl
"""
import re, sys, warnings
from collections import Counter
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font

warnings.filterwarnings('ignore')
UNIDADES = {'PIEZA': 'pieza', 'METRO': 'metro', 'PAR': 'par', 'KILO': 'kg', 'JUEGO': 'juego'}


def limpio(v):
    """Texto sin espacios al inicio/fin ni espacios dobles; None si queda vacío."""
    if v is None: return None
    s = re.sub(r'\s+', ' ', str(v)).strip()
    return s or None


def num(v, dec=2):
    """Número redondeado; None si está vacío, es #REF!, no es número o es 0."""
    if isinstance(v, str):
        try: v = float(v.replace(',', '.'))
        except ValueError: return None
    if not isinstance(v, (int, float)) or v <= 0: return None
    v = round(float(v), dec)
    return int(v) if v.is_integer() else v


def medida(v):
    """Medidas como texto: 6 → '6', 1.2 → '1.2', '3/4' → '3/4'."""
    if isinstance(v, float): v = round(v, 4); v = int(v) if v.is_integer() else v
    return limpio(v)


origen, destino = (sys.argv[1:3] + [None, None])[:2]
destino = destino or 'inventario_limpio.xlsx'
wb = load_workbook(origen, data_only=True)
articulos, revisar = [], []

# --- REGISTRO (encabezados en la fila 2, datos desde la 3) ---
for n, r in enumerate(wb['REGISTRO'].iter_rows(min_row=3, values_only=True), 3):
    codigo, nombre = limpio(r[1]), limpio(r[3])
    if not codigo and not nombre: continue
    if not codigo:
        revisar.append((n, 'REGISTRO', '', nombre, 'Sin código: es una nota, no se importó'))
        continue
    unidad_txt, cat, fam = limpio(r[8]), limpio(r[9]), limpio(r[10])
    unidad = UNIDADES.get((unidad_txt or '').upper())
    if not unidad:
        unidad = 'pieza'
        revisar.append((n, 'REGISTRO', codigo, nombre, f'Sin unidad válida ({unidad_txt}); se puso pieza'))
    if not cat:
        revisar.append((n, 'REGISTRO', codigo, nombre, 'Sin categoría'))
    if str(r[3]) != nombre:
        revisar.append((n, 'REGISTRO', codigo, nombre, 'Se quitaron espacios extra del nombre'))
    mo, mo_detalle = num(r[16]), limpio(r[17])
    if r[16] not in (None, '') and mo is None and str(r[16]).strip() not in ('0', '#REF!'):
        mo_detalle = ' / '.join(x for x in (limpio(r[16]), mo_detalle) if x)
    articulos.append(dict(fila=n, hoja='REGISTRO', codigo=codigo, nombre=nombre, tipo='herraje',
                          categoria=cat, familia=fam, modelo=limpio(r[11]), color=limpio(r[12]),
                          medida1=medida(r[5]), medida2=medida(r[6]), medida3=medida(r[4]),
                          m2=num(r[7], 4), unidad=unidad, costo_proveedor=num(r[13]),
                          costo_unitario=num(r[14]), precio_publico=num(r[15]), mano_obra=mo,
                          mano_obra_detalle=mo_detalle, referencia=limpio(r[2])))

# --- HERRAMIENTAS (encabezados en la fila 1; el nombre está en CONCEPTO) ---
i = 0
for n, r in enumerate(wb['HERRAMIENTAS'].iter_rows(min_row=2, values_only=True), 2):
    nombre = limpio(r[1])
    if not nombre: continue
    i += 1
    articulos.append(dict(fila=n, hoja='HERRAMIENTAS', codigo=f'HT-{i:03d}', nombre=nombre,
                          tipo='herramienta', categoria='HERRAMIENTA', unidad='pieza',
                          costo_unitario=num(r[9]), precio_publico=num(r[10]),
                          referencia=limpio(r[0])))

# --- Códigos repetidos: el primero se queda, los demás llevan -2, -3... ---
vistos = Counter()
for a in articulos:
    vistos[a['codigo']] += 1
    if vistos[a['codigo']] > 1:
        nuevo = f"{a['codigo']}-{vistos[a['codigo']]}"
        revisar.append((a['fila'], a['hoja'], nuevo, a['nombre'],
                        f"Código {a['codigo']} repetido; se renombró a {nuevo}"))
        a['codigo'] = nuevo

# --- Mismo nombre + medidas + marca (sin distinguir mayúsculas): no se importan ---
def identidad(a):
    return tuple((a.get(c) or '').lower() for c in ('nombre', 'medida1', 'medida2', 'medida3', 'marca'))
vistos = set()
for a in list(articulos):
    k = identidad(a)
    if k in vistos:
        revisar.append((a['fila'], a['hoja'], a['codigo'], a['nombre'],
                        'Mismo nombre, medidas y marca que otro; no se importó'))
        articulos.remove(a)
    vistos.add(k)

# --- Salida ---
out = Workbook()
ws = out.active
ws.title = 'articulos'
cab = ['codigo', 'nombre', 'tipo', 'categoria', 'familia', 'modelo', 'color', 'marca', 'medida1', 'medida2',
       'medida3', 'm2', 'unidad', 'costo_proveedor', 'costo_unitario', 'precio_publico', 'mano_obra',
       'mano_obra_detalle', 'referencia', 'stock_minimo', 'stock_inicial', 'activo']
ws.append(cab)
for a in articulos:
    a.setdefault('activo', 'sí')
    ws.append([a.get(c) for c in cab])
out.create_sheet('empleados').append(['nombre', 'activo'])
rv = out.create_sheet('revisar')
rv.append(['fila original', 'hoja', 'codigo', 'nombre', 'motivo'])
for x in sorted(revisar, key=lambda x: (x[1], x[0])): rv.append(list(x))
for h in out:
    for c in h[1]: c.font = Font(bold=True)
    h.freeze_panes = 'A2'
out.save(destino)

print(f'{len(articulos)} artículos ({sum(a["tipo"] == "herramienta" for a in articulos)} herramientas) → {destino}')
print(Counter(m.split(';')[0].split('(')[0].strip() for *_, m in revisar))
