import { Download, Search } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Cargando, Encabezado, ErrorCarga, Vacio } from '@/components/Estados'
import { COLOR_LUZ, Semaforo, TEXTO_LUZ } from '@/components/Semaforo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useExistencias, useHerramientasPrestadas } from '@/lib/consultas'
import { descargarCsv, hoyParaArchivo } from '@/lib/csv'
import {
  claveProducto,
  formatearCantidad,
  formatearFecha,
  type Luz,
  MARGEN_AMARILLO,
  medidas,
  nombreCompleto,
  semaforo,
} from '@/lib/formato'
import type { Existencia } from '@/lib/supabase'
import { cn } from '@/lib/utils'

type Pestana = 'todos' | 'herraje' | 'herramienta' | 'prestadas'

/**
 * Un renglón del inventario: un artículo o, con "Agrupar marcas", el mismo herraje
 * (nombre + medidas + unidad) de varias marcas con el stock y el mínimo sumados.
 */
type Renglon = {
  clave: string
  items: Existencia[]
  stock: number
  minimo: number
  luz: Luz
}

function renglon(clave: string, items: Existencia[]): Renglon {
  const stock = items.reduce((t, a) => t + (a.stock ?? 0), 0)
  const minimo = items.reduce((t, a) => t + (a.stock_minimo ?? 0), 0)
  // Un artículo negativo pone el grupo en rojo aunque la suma salga positiva.
  const negativo = items.some((a) => (a.stock ?? 0) < 0)
  return { clave, items, stock, minimo, luz: negativo ? 'rojo' : semaforo(stock, minimo) }
}

function agrupar(lista: Existencia[]): Renglon[] {
  const grupos = new Map<string, Existencia[]>()
  for (const a of lista) {
    const k = `${claveProducto(a)}|${a.unidad}`
    grupos.set(k, [...(grupos.get(k) ?? []), a])
  }
  return [...grupos].map(([k, items]) => renglon(k, items))
}

const FILTROS: { luz: Luz; etiqueta: string }[] = [
  { luz: 'rojo', etiqueta: 'Bajo mínimo' },
  { luz: 'amarillo', etiqueta: 'Cerca' },
  { luz: 'verde', etiqueta: 'Bien' },
  { luz: 'gris', etiqueta: 'Sin mínimo' },
]

/** Un renglón por artículo (también con "Agrupar marcas"), con su propio semáforo. */
function exportar(lista: Renglon[], pestana: Pestana) {
  const filas = lista.flatMap((r) =>
    r.items.map((a) => ({
      Código: a.codigo,
      Nombre: a.nombre,
      Largo: a.medida1,
      Ancho: a.medida2,
      'Calibre / grosor': a.medida3,
      Marca: a.marca,
      Tipo: a.tipo,
      Categoría: a.categoria,
      Unidad: a.unidad,
      Stock: a.stock ?? 0,
      'Stock mínimo': a.stock_minimo ?? 0,
      Semáforo: TEXTO_LUZ[renglon('', [a]).luz],
    })),
  )
  const sufijo = pestana === 'todos' ? '' : `_${pestana}s`
  descargarCsv(`inventario${sufijo}_${hoyParaArchivo()}.csv`, filas)
}

function Fila({ r }: { r: Renglon }) {
  const a = r.items[0]
  const grupo = r.items.length > 1
  const negativos = r.items.filter((x) => (x.stock ?? 0) < 0).length
  const m = medidas(a)
  return (
    <li className="flex items-center gap-3 py-3">
      <Semaforo luz={r.luz} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {grupo ? [a.nombre, m].filter(Boolean).join(' · ') : nombreCompleto(a)}
        </p>
        {grupo ? (
          // Desglose por marca: "Truper 30 · Fiero 15"
          <p className="text-muted-foreground text-sm">
            {r.items
              .map((x) => `${x.marca ?? 'Sin marca'} ${formatearCantidad(x.stock, x.unidad)}`)
              .join(' · ')}
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">
            {a.codigo}
            {a.categoria && ` · ${a.categoria}`}
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className={cn('font-semibold tabular-nums', r.luz === 'rojo' && 'text-destructive')}>
          {formatearCantidad(r.stock, a.unidad)}
        </span>
        {negativos > 0 ? (
          <Badge variant="destructive">Revisar entradas</Badge>
        ) : (
          r.minimo > 0 && (
            <span className="text-muted-foreground text-xs tabular-nums">mín {r.minimo}</span>
          )
        )}
        {grupo && (
          <span className="text-muted-foreground text-xs">{r.items.length} marcas</span>
        )}
      </div>
    </li>
  )
}

function Prestadas() {
  const prestadas = useHerramientasPrestadas()
  if (prestadas.isPending) return <Cargando />
  if (prestadas.error) return <ErrorCarga error={prestadas.error} />
  if (prestadas.data.length === 0) return <Vacio>Todas las herramientas están en el taller.</Vacio>
  return (
    <ul className="divide-y">
      {prestadas.data.map((p) => (
        <li key={`${p.empleado_id}-${p.articulo_id}`} className="flex justify-between gap-2 py-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{nombreCompleto({ ...p, nombre: p.articulo })}</p>
            <p className="text-muted-foreground text-sm">
              {p.empleado}
              {p.ultima_salida && ` · desde ${formatearFecha(p.ultima_salida)}`}
            </p>
          </div>
          <span className="font-semibold tabular-nums">
            {formatearCantidad(p.cantidad, p.unidad)}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function Inventario() {
  const [params, setParams] = useSearchParams()
  const pestana = (params.get('tab') as Pestana | null) ?? 'todos'
  // ?semaforo=rojo|amarillo|verde|gris; ?alertas=1 (enlace antiguo) equivale a rojo.
  const agrupado = params.get('agrupar') === '1'
  const filtroLuz = (params.get('semaforo') ??
    (params.get('alertas') === '1' ? 'rojo' : null)) as Luz | null
  const [busqueda, setBusqueda] = useState('')
  const existencias = useExistencias()

  function cambiarPestana(p: string) {
    const nuevos = new URLSearchParams(params)
    nuevos.set('tab', p)
    setParams(nuevos, { replace: true })
  }

  function cambiarFiltroLuz(l: Luz) {
    const nuevos = new URLSearchParams(params)
    nuevos.delete('alertas')
    if (l === filtroLuz) nuevos.delete('semaforo')
    else nuevos.set('semaforo', l)
    setParams(nuevos, { replace: true })
  }

  function cambiarAgrupado(v: boolean) {
    const nuevos = new URLSearchParams(params)
    if (v) nuevos.set('agrupar', '1')
    else nuevos.delete('agrupar')
    setParams(nuevos, { replace: true })
  }

  const texto = busqueda.trim().toLowerCase()
  const dePestana = (existencias.data ?? []).filter(
    (a) => pestana === 'todos' || a.tipo === pestana,
  )
  const renglones = agrupado
    ? agrupar(dePestana)
    : dePestana.map((a) => renglon(String(a.id), [a]))
  const conteo = { rojo: 0, amarillo: 0, verde: 0, gris: 0 }
  for (const r of renglones) conteo[r.luz]++
  const coincide = (a: Existencia) =>
    [a.nombre, a.codigo, a.categoria, a.marca, a.medida1, a.medida2, a.medida3].some((v) =>
      v?.toLowerCase().includes(texto),
    )
  const lista = renglones.filter(
    (r) => (!filtroLuz || r.luz === filtroLuz) && (!texto || r.items.some(coincide)),
  )

  return (
    <div>
      <Encabezado titulo="Inventario">
        {pestana !== 'prestadas' && (
          <Button
            variant="outline"
            size="sm"
            disabled={lista.length === 0}
            onClick={() => exportar(lista, pestana)}
          >
            <Download /> Descargar CSV
          </Button>
        )}
      </Encabezado>
      <Tabs value={pestana} onValueChange={cambiarPestana} className="mb-4">
        <TabsList className="w-full">
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="herraje">Herrajes</TabsTrigger>
          <TabsTrigger value="herramienta">Herramientas</TabsTrigger>
          <TabsTrigger value="prestadas">Prestadas</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent>
          {pestana === 'prestadas' ? (
            <Prestadas />
          ) : (
            <>
              <div className="mb-3 space-y-2">
                <div className="relative">
                  <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por nombre, código, medida o marca"
                    className="h-11 pl-9"
                    aria-label="Buscar artículo"
                  />
                </div>
                {/* Semáforo: cuántos hay de cada color; tocar uno filtra la lista. */}
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por semáforo">
                  {FILTROS.map((f) => (
                    <button
                      key={f.luz}
                      type="button"
                      aria-pressed={filtroLuz === f.luz}
                      onClick={() => cambiarFiltroLuz(f.luz)}
                      className={cn(
                        'flex h-9 items-center gap-2 rounded-full border px-3 text-sm transition-colors',
                        filtroLuz === f.luz
                          ? 'border-foreground bg-accent font-medium'
                          : 'hover:bg-accent/60',
                      )}
                    >
                      <span className={cn('size-2.5 rounded-full', COLOR_LUZ[f.luz])} />
                      {f.etiqueta}
                      <span className="text-muted-foreground tabular-nums">{conteo[f.luz]}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={agrupado}
                      onChange={(e) => cambiarAgrupado(e.target.checked)}
                    />
                    Agrupar marcas
                  </label>
                  <p className="text-muted-foreground text-xs">
                    Amarillo: hasta {MARGEN_AMARILLO} veces el stock mínimo.
                  </p>
                </div>
              </div>
              {existencias.isPending ? (
                <Cargando filas={6} />
              ) : existencias.error ? (
                <ErrorCarga error={existencias.error} />
              ) : lista.length === 0 ? (
                <Vacio>No hay artículos que coincidan.</Vacio>
              ) : (
                <ul className="divide-y">
                  {lista.map((r) => (
                    <Fila key={r.clave} r={r} />
                  ))}
                </ul>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
