import { Ban, FilterX } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Cargando, Encabezado, ErrorCarga, Vacio } from '@/components/Estados'
import { FilaMovimiento } from '@/components/FilaMovimiento'
import { Selector } from '@/components/Selector'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/lib/auth'
import {
  useArticulos,
  useCancelarMovimiento,
  useEmpleados,
  useMovimientos,
  useObras,
  type FiltrosMovimientos,
  type Movimiento,
} from '@/lib/consultas'
import { ETIQUETA_TIPO, formatearCantidad, mensajeError, nombreCompleto } from '@/lib/formato'

function CancelarDialog({ m, onCerrar }: { m: Movimiento | null; onCerrar: () => void }) {
  const [motivo, setMotivo] = useState('')
  const cancelar = useCancelarMovimiento()

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    if (!m || !motivo.trim()) return
    try {
      await cancelar.mutateAsync({ id: m.id, motivo: motivo.trim() })
      toast.success('Movimiento cancelado')
      setMotivo('')
      onCerrar()
    } catch (err) {
      toast.error('No se pudo cancelar', { description: mensajeError(err) })
    }
  }

  return (
    <Dialog open={!!m} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent>
        <form onSubmit={confirmar} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Cancelar movimiento</DialogTitle>
            <DialogDescription>
              {m &&
                `${ETIQUETA_TIPO[m.tipo as keyof typeof ETIQUETA_TIPO]} de ${formatearCantidad(m.cantidad, m.articulo?.unidad)} · ${m.articulo ? nombreCompleto(m.articulo) : ''}`}
              . El movimiento no se borra: queda marcado como cancelado y deja de contar en el
              stock.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="motivo">Motivo</Label>
            <Textarea
              id="motivo"
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej. Se registró la cantidad equivocada"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar}>
              Volver
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={cancelar.isPending || !motivo.trim()}
            >
              {cancelar.isPending ? 'Cancelando…' : 'Cancelar movimiento'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function Movimientos() {
  const { esAdmin } = useAuth()
  const [params] = useSearchParams()
  const [f, setF] = useState<FiltrosMovimientos>(() => {
    const obra = Number(params.get('obra'))
    return obra > 0 ? { obraId: obra } : {}
  })
  const [aCancelar, setACancelar] = useState<Movimiento | null>(null)
  const movimientos = useMovimientos(f)
  const empleados = useEmpleados()
  const articulos = useArticulos()
  const obras = useObras()

  const hayFiltros = Object.values(f).some((v) => v !== undefined && v !== false)

  return (
    <div>
      <Encabezado titulo="Movimientos">
        {hayFiltros && (
          <Button variant="ghost" size="sm" onClick={() => setF({})}>
            <FilterX /> Limpiar filtros
          </Button>
        )}
      </Encabezado>

      <Card className="mb-4">
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="desde">Desde</Label>
            <Input
              id="desde"
              type="date"
              className="h-11"
              value={f.desde ?? ''}
              onChange={(e) => setF({ ...f, desde: e.target.value || undefined })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="hasta">Hasta</Label>
            <Input
              id="hasta"
              type="date"
              className="h-11"
              value={f.hasta ?? ''}
              onChange={(e) => setF({ ...f, hasta: e.target.value || undefined })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-empleado">Trabajador</Label>
            <Selector
              id="f-empleado"
              opciones={(empleados.data ?? []).map((e) => ({ valor: e.id, etiqueta: e.nombre }))}
              valor={f.empleadoId ?? null}
              onCambio={(v) => setF({ ...f, empleadoId: v ?? undefined })}
              placeholder="Todos"
              permitirQuitar
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-articulo">Artículo</Label>
            <Selector
              id="f-articulo"
              opciones={(articulos.data ?? []).map((a) => ({
                valor: a.id,
                etiqueta: nombreCompleto(a),
                detalle: a.codigo,
              }))}
              valor={f.articuloId ?? null}
              onCambio={(v) => setF({ ...f, articuloId: v ?? undefined })}
              placeholder="Todos"
              permitirQuitar
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-obra">Obra</Label>
            <Selector
              id="f-obra"
              opciones={(obras.data ?? []).map((o) => ({
                valor: o.id,
                etiqueta: `${o.codigo} · ${o.nombre}`,
                detalle: o.cliente?.nombre,
              }))}
              valor={f.obraId ?? null}
              onCambio={(v) => setF({ ...f, obraId: v ?? undefined })}
              placeholder="Todas"
              permitirQuitar
            />
          </div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm">
            <input
              type="checkbox"
              className="size-4"
              checked={!!f.incluirCancelados}
              onChange={(e) => setF({ ...f, incluirCancelados: e.target.checked || undefined })}
            />
            Mostrar cancelados
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {movimientos.isPending ? (
            <Cargando filas={6} />
          ) : movimientos.error ? (
            <ErrorCarga error={movimientos.error} />
          ) : movimientos.data.length === 0 ? (
            <Vacio>No hay movimientos con estos filtros.</Vacio>
          ) : (
            <>
              <ul className="divide-y">
                {movimientos.data.map((m) => (
                  <FilaMovimiento
                    key={m.id}
                    m={m}
                    accion={
                      esAdmin &&
                      m.estatus === 'activo' && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-muted-foreground"
                          onClick={() => setACancelar(m)}
                        >
                          <Ban /> Cancelar
                        </Button>
                      )
                    }
                  />
                ))}
              </ul>
              {movimientos.data.length === 200 && (
                <p className="text-muted-foreground pt-3 text-center text-xs">
                  Se muestran los 200 más recientes. Usa los filtros para ver otros.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <CancelarDialog m={aCancelar} onCerrar={() => setACancelar(null)} />
    </div>
  )
}
