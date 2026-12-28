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
import { useImportarArticulos } from '@/lib/consultas'
import { mensajeError } from '@/lib/formato'
import { UNIDADES, type Articulo, type Tablas } from '@/lib/supabase'

type Fila = Tablas['articulos']['Insert']
const COLUMNAS = ['codigo', 'nombre', 'tipo', 'categoria', 'unidad', 'stock_minimo', 'activo']

/** "Código" → "codigo", "Stock mínimo" → "stock_minimo". */
const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, '_')

function descargarPlantilla() {
  const csv =
    COLUMNAS.join(',') +
    '\nHBIS-001,Bisagra 3" acero,herraje,Herraje / Bisagras,pieza,10,sí' +
    '\nHT-200,Taladro percutor,herramienta,Herramienta,pieza,0,sí\n'
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'plantilla_articulos.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function validar(datos: Record<string, string>[]) {
  const filas: Fila[] = []
  const errores: string[] = []
  const vistos = new Set<string>()
  datos.forEach((d, i) => {
    const r = i + 2 // renglón en el archivo (1 = encabezados)
    const codigo = d.codigo?.trim()
    const nombre = d.nombre?.trim()
    const tipo = (d.tipo?.trim().toLowerCase() || 'herraje') as string
    const unidad = (d.unidad?.trim().toLowerCase() || 'pieza') as string
    const minimo = d.stock_minimo?.trim() ? Number(d.stock_minimo.replace(',', '.')) : 0
    const activo = !['no', 'false', '0'].includes(d.activo?.trim().toLowerCase() ?? '')
    if (!codigo && !nombre) return
    if (!codigo) return void errores.push(`Renglón ${r}: falta el código`)
    if (!nombre) return void errores.push(`Renglón ${r}: falta el nombre`)
    if (vistos.has(codigo)) return void errores.push(`Renglón ${r}: el código ${codigo} está repetido`)
    if (tipo !== 'herraje' && tipo !== 'herramienta')
      return void errores.push(`Renglón ${r}: tipo "${tipo}" no válido (herraje o herramienta)`)
    if (!(UNIDADES as readonly string[]).includes(unidad))
      return void errores.push(`Renglón ${r}: unidad "${unidad}" no válida`)
    if (Number.isNaN(minimo) || minimo < 0)
      return void errores.push(`Renglón ${r}: stock mínimo no válido`)
    vistos.add(codigo)
    filas.push({ codigo, nombre, tipo, unidad, categoria: d.categoria?.trim() || null, stock_minimo: minimo, activo })
  })
  return { filas, errores }
}

export function ImportarArticulos({ existentes }: { existentes: Articulo[] }) {
  const [abierto, setAbierto] = useState(false)
  const [resultado, setResultado] = useState<{ filas: Fila[]; errores: string[] } | null>(null)
  const importar = useImportarArticulos()
  const codigos = new Set(existentes.map((a) => a.codigo))
  const nuevos = resultado?.filas.filter((f) => !codigos.has(f.codigo)).length ?? 0

  function leer(archivo: File) {
    Papa.parse<Record<string, string>>(archivo, {
      header: true,
      skipEmptyLines: true,
      transformHeader: normalizar,
      complete: ({ data, meta }) => {
        const faltan = ['codigo', 'nombre'].filter((c) => !meta.fields?.includes(c))
        setResultado(
          faltan.length
            ? { filas: [], errores: [`Faltan las columnas: ${faltan.join(', ')}. Usa la plantilla.`] }
            : validar(data),
        )
      },
      error: (e) => setResultado({ filas: [], errores: [e.message] }),
    })
  }

  async function confirmar() {
    if (!resultado) return
    try {
      await importar.mutateAsync(resultado.filas)
      toast.success(`${resultado.filas.length} artículos importados`)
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
          <Upload /> Importar CSV
        </Button>
      </div>
      <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar artículos</DialogTitle>
            <DialogDescription>
              Sube un archivo CSV (en Excel: Archivo → Guardar como → CSV). Si un código ya existe,
              se actualiza; si no, se crea.
            </DialogDescription>
          </DialogHeader>
          <Button variant="link" className="h-auto justify-start p-0" onClick={descargarPlantilla}>
            <Download /> Descargar plantilla
          </Button>
          <input
            type="file"
            accept=".csv,text/csv"
            className="file:bg-muted text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2"
            onChange={(e) => e.target.files?.[0] && leer(e.target.files[0])}
          />
          {resultado && (
            <div className="space-y-2 text-sm">
              {resultado.filas.length > 0 && (
                <p>
                  <strong>{nuevos}</strong> nuevos ·{' '}
                  <strong>{resultado.filas.length - nuevos}</strong> por actualizar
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
