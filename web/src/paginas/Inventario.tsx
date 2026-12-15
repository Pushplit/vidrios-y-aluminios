import { Search } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Cargando, Encabezado, ErrorCarga, Vacio } from '@/components/Estados'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useExistencias, useHerramientasPrestadas } from '@/lib/consultas'
import { formatearCantidad, formatearFecha } from '@/lib/formato'
import type { Existencia } from '@/lib/supabase'
import { cn } from '@/lib/utils'

type Pestana = 'todos' | 'herraje' | 'herramienta' | 'prestadas'

function estado(a: Existencia) {
  const stock = a.stock ?? 0
  if (stock < 0) return 'negativo'
  if ((a.stock_minimo ?? 0) > 0 && stock <= (a.stock_minimo ?? 0)) return 'bajo'
  return 'ok'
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
            <p className="truncate font-medium">{p.articulo}</p>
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
  const soloAlertas = params.get('alertas') === '1'
  const [busqueda, setBusqueda] = useState('')
  const existencias = useExistencias()

  function cambiarPestana(p: string) {
    const nuevos = new URLSearchParams(params)
    nuevos.set('tab', p)
    setParams(nuevos, { replace: true })
  }

  function cambiarAlertas(v: boolean) {
    const nuevos = new URLSearchParams(params)
    if (v) nuevos.set('alertas', '1')
    else nuevos.delete('alertas')
    setParams(nuevos, { replace: true })
  }

  const texto = busqueda.trim().toLowerCase()
  const lista = (existencias.data ?? []).filter(
    (a) =>
      (pestana === 'todos' || a.tipo === pestana) &&
      (!soloAlertas || estado(a) !== 'ok') &&
      (!texto ||
        a.nombre?.toLowerCase().includes(texto) ||
        a.codigo?.toLowerCase().includes(texto) ||
        a.categoria?.toLowerCase().includes(texto)),
  )

  return (
    <div>
      <Encabezado titulo="Inventario" />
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
              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por nombre, código o categoría"
                    className="h-11 pl-9"
                    aria-label="Buscar artículo"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={soloAlertas}
                    onChange={(e) => cambiarAlertas(e.target.checked)}
                  />
                  Solo alertas
                </label>
              </div>
              {existencias.isPending ? (
                <Cargando filas={6} />
              ) : existencias.error ? (
                <ErrorCarga error={existencias.error} />
              ) : lista.length === 0 ? (
                <Vacio>No hay artículos que coincidan.</Vacio>
              ) : (
                <ul className="divide-y">
                  {lista.map((a) => {
                    const e = estado(a)
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{a.nombre}</p>
                          <p className="text-muted-foreground text-sm">
                            {a.codigo}
                            {a.categoria && ` · ${a.categoria}`}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              'font-semibold tabular-nums',
                              e === 'negativo' && 'text-destructive',
                              e === 'bajo' && 'text-amber-700',
                            )}
                          >
                            {formatearCantidad(a.stock, a.unidad)}
                          </span>
                          {e === 'bajo' && (
                            <Badge variant="outline" className="border-amber-300 text-amber-700">
                              Bajo mínimo ({a.stock_minimo})
                            </Badge>
                          )}
                          {e === 'negativo' && (
                            <Badge variant="destructive">Revisar entradas</Badge>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
