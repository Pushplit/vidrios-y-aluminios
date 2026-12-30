import Papa from 'papaparse'
import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { type FilaImportacion, useImportarArticulos } from '@/lib/consultas'
import { claveArticulo, limpiarTexto, mensajeError, variante } from '@/lib/formato'
import { UNIDADES, type Articulo } from '@/lib/supabase'

type Fila = FilaImportacion
// prettier-ignore
const COLUMNAS = [
  'codigo', 'nombre', 'tipo', 'categoria', 'familia', 'modelo', 'color', 'marca', 'medida1', 'medida2',
  'medida3', 'm2', 'unidad', 'costo_proveedor', 'costo_unitario', 'precio_publico', 'mano_obra',
  'mano_obra_detalle', 'referencia', 'stock_minimo', 'stock_inicial', 'activo',
]

/** "Código" → "codigo", "Stock mínimo" → "stock_minimo". */
const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, '_')

function descargarPlantilla() {
  const csv =
    COLUMNAS.join(',') +
    '\nHBIL3CH,"Bisagra de libro 3"" champan pulido",herraje,Herraje,Apertura,Libro,Champange,Phillips,3,,,,' +
    'pieza,25,25,40,50,por bisagra,,10,50,sí' +
    '\nHT-001,Taladro percutor,herramienta,Herramienta,,,,Truper,,,,,pieza,,1200,1680,,,,0,2,sí\n'
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'plantilla_articulos.csv'
  a.click()
  URL.revokeObjectURL(url)
}

// Columnas opcionales: si el archivo no las trae, al actualizar se conserva lo guardado.
const TEXTOS = [
  'categoria',
  'familia',
  'modelo',
  'color',
  'marca',
  'medida1',
  'medida2',
  'medida3',
  'mano_obra_detalle',
  'referencia',
] as const
const NUMEROS = ['m2', 'costo_proveedor', 'costo_unitario', 'precio_publico', 'mano_obra'] as const

/** "" → null; "1,5" → 1.5; texto no numérico → NaN. */
const numero = (v: string | undefined) => (v?.trim() ? Number(v.replace(',', '.')) : null)

function validar(datos: Record<string, string>[], campos: string[], existentes: Articulo[]) {
  const filas: Fila[] = []
  const errores: string[] = []
  // código → renglón y nombre; nombre+medidas+marca → renglón y código; para explicar repetidos.
  const vistos = new Map<string, { r: number; nombre: string }>()
  const identidades = new Map<string, { r: number; codigo: string }>()
  const trae = new Set(campos)
  const existentesPorCodigo = new Map(existentes.map((a) => [a.codigo, a]))
  // nombre+medidas+marca → código ya guardado, para detectar repetidos con otro código
  const identidadesBD = new Map(existentes.map((a) => [claveArticulo(a), a.codigo]))
  datos.forEach((d, i) => {
    const r = i + 2 // renglón en el archivo (1 = encabezados)
    const codigo = d.codigo?.trim()
    const nombre = limpiarTexto(d.nombre ?? '')
    if (!codigo && !nombre) return
    // "Renglón 5 · HBIL3CH · Bisagra de libro 3": …" para ubicar el producto de un vistazo.
    const error = (msg: string) =>
      void errores.push([`Renglón ${r}`, codigo, nombre].filter(Boolean).join(' · ') + `: ${msg}`)
    if (!codigo) return error('falta el código')
    if (!nombre) return error('falta el nombre')
    const mismoCodigo = vistos.get(codigo)
    if (mismoCodigo)
      return error(`código repetido (también en el renglón ${mismoCodigo.r}: "${mismoCodigo.nombre}")`)
    const fila: Fila = { codigo, nombre, stock_inicial: numero(d.stock_inicial) }
    if (trae.has('tipo')) {
      const tipo = d.tipo?.trim().toLowerCase() || 'herraje'
      if (tipo !== 'herraje' && tipo !== 'herramienta')
        return error(`tipo "${tipo}" no válido (herraje o herramienta)`)
      fila.tipo = tipo
    }
    if (trae.has('unidad')) {
      const unidad = d.unidad?.trim().toLowerCase() || 'pieza'
      if (!(UNIDADES as readonly string[]).includes(unidad))
        return error(`unidad "${unidad}" no válida`)
      fila.unidad = unidad
    }
    for (const c of TEXTOS) if (trae.has(c)) fila[c] = limpiarTexto(d[c] ?? '') || null
    for (const c of [...NUMEROS, 'stock_minimo', 'stock_inicial'] as const) {
      if (!trae.has(c)) continue
      const n = numero(d[c])
      if (n !== null && (Number.isNaN(n) || n < 0))
        return error(`${c.replace('_', ' ')} "${d[c]}" no es un número válido`)
      if (c === 'stock_minimo') fila.stock_minimo = n ?? 0
      else if (c !== 'stock_inicial') fila[c] = n
    }
    if (trae.has('activo'))
      fila.activo = !['no', 'false', '0'].includes(d.activo?.trim().toLowerCase() ?? '')

    // Nombre + medidas + marca no se repiten. Si el archivo no trae medidas o marca y el
    // código ya existe, cuentan las guardadas (porque no se van a cambiar).
    const guardado = existentesPorCodigo.get(codigo)
    const ident = { ...guardado, ...fila }
    const clave = claveArticulo(ident)
    const desc = variante(ident)
    const como = `mismo nombre${desc ? `, medidas y marca (${desc})` : ' sin medidas ni marca'}`
    const mismo = identidades.get(clave)
    if (mismo)
      return error(`repetido: ${como} que el renglón ${mismo.r} (código ${mismo.codigo})`)
    const otro = identidadesBD.get(clave)
    if (otro && otro !== codigo) return error(`ya existe en la app con el código ${otro}: ${como}`)
    vistos.set(codigo, { r, nombre })
    identidades.set(clave, { r, codigo })
    filas.push(fila)
  })
  return { filas, errores }
}

/** Lee un .xlsx (hoja "articulos" o la primera) como filas de texto con encabezados normalizados. */
async function leerExcel(archivo: File) {
  const { default: leer } = await import('read-excel-file/browser')
  const hojas = await leer(archivo)
  const hoja = hojas.find((h) => normalizar(h.sheet) === 'articulos') ?? hojas[0]
  const [cab = [], ...resto] = hoja?.data ?? []
  const campos = cab.map((c) => normalizar(String(c ?? '')))
  const datos = resto.map((fila) =>
    Object.fromEntries(campos.map((c, i) => [c, fila[i] == null ? '' : String(fila[i])])),
  )
  return { campos, datos }
}

export function ImportarArticulos({ existentes }: { existentes: Articulo[] }) {
  const [abierto, setAbierto] = useState(false)
  const [resultado, setResultado] = useState<{ filas: Fila[]; errores: string[] } | null>(null)
  const importar = useImportarArticulos()
  const codigos = new Set(existentes.map((a) => a.codigo))
  const nuevas = resultado?.filas.filter((f) => !codigos.has(f.codigo)) ?? []
  const conStock = resultado?.filas.filter((f) => (f.stock_inicial ?? 0) > 0) ?? []
  const stockNuevos = conStock.filter((f) => !codigos.has(f.codigo)).length
  const stockIgnorado = conStock.length - stockNuevos

  function procesar(campos: string[], datos: Record<string, string>[]) {
    const faltan = ['codigo', 'nombre'].filter((c) => !campos.includes(c))
    setResultado(
      faltan.length
        ? { filas: [], errores: [`Faltan las columnas: ${faltan.join(', ')}. Usa la plantilla.`] }
        : validar(datos, campos, existentes),
    )
  }

  function leer(archivo: File) {
    if (/\.xlsx$/i.test(archivo.name)) {
      leerExcel(archivo)
        .then(({ campos, datos }) => procesar(campos, datos))
        .catch((e: unknown) =>
          setResultado({ filas: [], errores: [`No se pudo leer el Excel: ${mensajeError(e)}`] }),
        )
      return
    }
    Papa.parse<Record<string, string>>(archivo, {
      header: true,
      skipEmptyLines: true,
      transformHeader: normalizar,
      complete: ({ data, meta }) => procesar(meta.fields ?? [], data),
      error: (e) => setResultado({ filas: [], errores: [e.message] }),
    })
  }

  async function confirmar() {
    if (!resultado) return
    try {
      const r = await importar.mutateAsync(resultado.filas)
      toast.success(`${r.nuevos} nuevos · ${r.actualizados} actualizados`, {
        description: r.entradas ? `${r.entradas} entradas de stock inicial registradas` : undefined,
      })
      cerrar()
    } catch (err) {
      toast.error('No se pudo importar', { description: mensajeError(err) })
    }
  }

  function cerrar() {
    setAbierto(false)
    setResultado(null)
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button variant="outline" className="h-10" onClick={() => setAbierto(true)}>
          <Upload /> Importar
        </Button>
      </div>
      <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar artículos</DialogTitle>
            <DialogDescription>
              Sube un archivo Excel (.xlsx) o CSV. Si un código ya existe, se actualiza; si no, se
              crea. El stock inicial solo se registra en artículos nuevos, como una entrada.
            </DialogDescription>
          </DialogHeader>
          <Button variant="link" className="h-auto justify-start p-0" onClick={descargarPlantilla}>
            <Download /> Descargar plantilla
          </Button>
          <input
            type="file"
            accept=".csv,text/csv,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="file:bg-muted text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2"
            onChange={(e) => e.target.files?.[0] && leer(e.target.files[0])}
          />
          {resultado && (
            <div className="space-y-2 text-sm">
              {resultado.filas.length > 0 && (
                <p>
                  <strong>{nuevas.length}</strong> nuevos ·{' '}
                  <strong>{resultado.filas.length - nuevas.length}</strong> por actualizar
                  {stockNuevos > 0 && (
                    <>
                      {' '}
                      · <strong>{stockNuevos}</strong> con stock inicial
                    </>
                  )}
                </p>
              )}
              {stockIgnorado > 0 && (
                <p className="text-muted-foreground">
                  {stockIgnorado} artículos ya existen: su stock inicial se ignorará (para ajustar
                  su stock registra una entrada).
                </p>
              )}
              {resultado.errores.length > 0 && (
                <div className="bg-destructive/10 text-destructive max-h-40 overflow-y-auto rounded-md p-3">
                  <p className="mb-1 font-medium">
                    {resultado.errores.length} renglones con errores (no se importarán):
                  </p>
                  <ul className="list-disc pl-4">
                    {resultado.errores.slice(0, 50).map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={cerrar}>
              Cancelar
            </Button>
            <Button
              disabled={!resultado?.filas.length || importar.isPending}
              onClick={confirmar}
            >
              {importar.isPending ? 'Importando…' : `Importar ${resultado?.filas.length ?? ''}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
