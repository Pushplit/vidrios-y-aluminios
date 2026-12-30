import { AlertTriangle, Minus, Plus } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Encabezado } from '@/components/Estados'
import { NuevaObraDialog } from '@/components/NuevaObraDialog'
import { Selector, type Opcion } from '@/components/Selector'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useEmpleados,
  useExistencias,
  useHerramientasPrestadas,
  useObras,
  useRegistrarMovimiento,
} from '@/lib/consultas'
import { ETIQUETA_TIPO, formatearCantidad, mensajeError, nombreCompleto } from '@/lib/formato'
import type { TipoMovimiento } from '@/lib/supabase'
import { cn } from '@/lib/utils'

const TIPOS: { valor: TipoMovimiento; ayuda: string }[] = [
  { valor: 'salida', ayuda: 'Un trabajador se lleva algo' },
  { valor: 'devolucion', ayuda: 'Un trabajador regresa algo' },
  { valor: 'entrada', ayuda: 'Llegó material nuevo' },
]

export function Registrar() {
  const [tipo, setTipo] = useState<TipoMovimiento>('salida')
  const [empleadoId, setEmpleadoId] = useState<number | null>(null)
  const [articuloId, setArticuloId] = useState<number | null>(null)
  const [obraId, setObraId] = useState<number | null>(null)
  const [cantidad, setCantidad] = useState('1')
  const [intentado, setIntentado] = useState(false)

  const empleados = useEmpleados({ soloActivos: true })
  const existencias = useExistencias()
  const obras = useObras({ soloAbiertas: true })
  const prestadas = useHerramientasPrestadas()
  const registrar = useRegistrarMovimiento()

  const requiereEmpleado = tipo !== 'entrada'
  const articulo = existencias.data?.find((a) => a.id === articuloId)
  const n = Number(cantidad.replace(',', '.'))
  const cantidadValida = Number.isFinite(n) && n > 0

  const opcionesEmpleados: Opcion[] = useMemo(
    () => (empleados.data ?? []).map((e) => ({ valor: e.id, etiqueta: e.nombre })),
    [empleados.data],
  )
  const opcionesArticulos: Opcion[] = useMemo(
    () =>
      (existencias.data ?? []).map((a) => ({
        valor: a.id!,
        etiqueta: nombreCompleto(a),
        detalle: `${a.codigo} · ${formatearCantidad(a.stock, a.unidad)}`,
        buscar: `${a.codigo} ${a.categoria ?? ''}`,
      })),
    [existencias.data],
  )
  const opcionesObras: Opcion[] = useMemo(
    () =>
      (obras.data ?? []).map((o) => ({
        valor: o.id,
        etiqueta: `${o.codigo} · ${o.nombre}`,
        detalle: o.cliente?.nombre,
      })),
    [obras.data],
  )

  // Lo que el empleado tiene prestado de este artículo (para devoluciones).
  const enSuPoder = prestadas.data?.find(
    (p) => p.empleado_id === empleadoId && p.articulo_id === articuloId,
  )
  const quedaNegativo =
    tipo === 'salida' && articulo && cantidadValida && (articulo.stock ?? 0) - n < 0

  function ajustar(delta: number) {
    const actual = cantidadValida ? n : 0
    setCantidad(String(Math.max(1, actual + delta)))
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setIntentado(true)
    if (!articuloId || !cantidadValida || (requiereEmpleado && !empleadoId)) return

    try {
      await registrar.mutateAsync({
        tipo,
        articulo_id: articuloId,
        empleado_id: requiereEmpleado ? empleadoId : null,
        obra_id: requiereEmpleado ? obraId : null,
        cantidad: n,
      })
      const quien = requiereEmpleado
        ? ` · ${empleados.data?.find((x) => x.id === empleadoId)?.nombre}`
        : ''
      toast.success(`${ETIQUETA_TIPO[tipo]} registrada`, {
        description: `${formatearCantidad(n, articulo?.unidad)} de ${articulo ? nombreCompleto(articulo) : ''}${quien}`,
      })
      // Se conservan tipo, empleado y obra para registrar varias cosas seguidas.
      setArticuloId(null)
      setCantidad('1')
      setIntentado(false)
    } catch (err) {
      toast.error('No se pudo registrar', { description: mensajeError(err) })
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <Encabezado titulo="Registrar movimiento" />
      <Card>
        <CardContent>
          <form onSubmit={guardar} className="space-y-5" noValidate>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">¿Qué pasó?</legend>
              <div className="grid grid-cols-3 gap-2">
                {TIPOS.map((t) => (
                  <button
                    key={t.valor}
                    type="button"
                    aria-pressed={tipo === t.valor}
                    onClick={() => setTipo(t.valor)}
                    className={cn(
                      'rounded-lg border px-2 py-3 text-sm font-medium transition-colors',
                      tipo === t.valor
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'hover:bg-muted',
                    )}
                  >
                    {ETIQUETA_TIPO[t.valor]}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                {TIPOS.find((t) => t.valor === tipo)?.ayuda}
              </p>
            </fieldset>

            {requiereEmpleado && (
              <div className="space-y-2">
                <Label htmlFor="empleado">Trabajador</Label>
                <Selector
                  id="empleado"
                  opciones={opcionesEmpleados}
                  valor={empleadoId}
                  onCambio={setEmpleadoId}
                  placeholder="Elige al trabajador"
                  invalido={intentado && !empleadoId}
                />
                {intentado && !empleadoId && (
                  <p className="text-destructive text-sm">Elige quién se lo lleva o lo regresa.</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="articulo">Artículo</Label>
              <Selector
                id="articulo"
                opciones={opcionesArticulos}
                valor={articuloId}
                onCambio={setArticuloId}
                placeholder="Busca por nombre o código"
                invalido={intentado && !articuloId}
              />
              {intentado && !articuloId && (
                <p className="text-destructive text-sm">Elige un artículo.</p>
              )}
              {tipo === 'devolucion' && enSuPoder && (
                <p className="text-muted-foreground text-sm">
                  Tiene en su poder: {formatearCantidad(enSuPoder.cantidad, enSuPoder.unidad)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="cantidad">
                Cantidad{articulo?.unidad && articulo.unidad !== 'pieza' && ` (${articulo.unidad})`}
              </Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="size-12"
                  onClick={() => ajustar(-1)}
                  aria-label="Menos"
                >
                  <Minus />
                </Button>
                <Input
                  id="cantidad"
                  inputMode="decimal"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  onFocus={(e) => e.target.select()}
                  aria-invalid={(intentado && !cantidadValida) || undefined}
                  className="h-12 flex-1 text-center text-lg font-semibold"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="size-12"
                  onClick={() => ajustar(1)}
                  aria-label="Más"
                >
                  <Plus />
                </Button>
              </div>
              {intentado && !cantidadValida && (
                <p className="text-destructive text-sm">La cantidad debe ser mayor a 0.</p>
              )}
              {quedaNegativo && (
                <p className="flex items-center gap-1.5 text-sm text-amber-700">
                  <AlertTriangle className="size-4" />
                  Solo hay {formatearCantidad(articulo.stock, articulo.unidad)} registradas. Se
                  guardará igual y aparecerá en alertas.
                </p>
              )}
            </div>

            {requiereEmpleado && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="obra">
                    Obra <span className="text-muted-foreground font-normal">(opcional)</span>
                  </Label>
                  <NuevaObraDialog onCreada={setObraId} />
                </div>
                <Selector
                  id="obra"
                  opciones={opcionesObras}
                  valor={obraId}
                  onCambio={setObraId}
                  placeholder="Sin obra"
                  textoVacio="No hay obras abiertas con ese nombre"
                  permitirQuitar
                />
              </div>
            )}

            <Button type="submit" className="h-12 w-full text-base" disabled={registrar.isPending}>
              {registrar.isPending ? 'Guardando…' : `Registrar ${ETIQUETA_TIPO[tipo].toLowerCase()}`}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
