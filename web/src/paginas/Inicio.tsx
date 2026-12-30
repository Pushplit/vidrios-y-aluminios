import { AlertTriangle, ChevronRight, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Cargando, ErrorCarga, Vacio } from '@/components/Estados'
import { FilaMovimiento } from '@/components/FilaMovimiento'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAlertas, useHerramientasPrestadas, useMovimientos } from '@/lib/consultas'
import { formatearCantidad, formatearFecha, nombreCompleto } from '@/lib/formato'

function VerTodo({ a }: { a: string }) {
  return (
    <CardAction>
      <Link to={a} className="text-primary flex items-center text-sm">
        Ver todo <ChevronRight className="size-4" />
      </Link>
    </CardAction>
  )
}

function Tarjeta({
  titulo,
  icono,
  a,
  children,
}: {
  titulo: ReactNode
  icono?: ReactNode
  a: string
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icono}
          {titulo}
        </CardTitle>
        <VerTodo a={a} />
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export function Inicio() {
  const alertas = useAlertas()
  const prestadas = useHerramientasPrestadas()
  const ultimos = useMovimientos({ limite: 6 })

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Tarjeta
        titulo={`Alertas de stock${alertas.data ? ` (${alertas.data.length})` : ''}`}
        icono={<AlertTriangle className="size-5 text-amber-600" />}
        a="/inventario?semaforo=rojo"
      >
        {alertas.isPending ? (
          <Cargando filas={2} />
        ) : alertas.error ? (
          <ErrorCarga error={alertas.error} />
        ) : alertas.data.length === 0 ? (
          <Vacio>Todo en orden: ningún artículo bajo el mínimo.</Vacio>
        ) : (
          <ul className="divide-y">
            {alertas.data.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                <span className="truncate">{nombreCompleto(a)}</span>
                <span
                  className={
                    (a.stock ?? 0) < 0
                      ? 'text-destructive font-semibold tabular-nums'
                      : 'font-semibold text-amber-700 tabular-nums'
                  }
                >
                  {formatearCantidad(a.stock, a.unidad)}
                  <span className="text-muted-foreground font-normal">
                    {' '}
                    / mín {a.stock_minimo}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta
        titulo="Herramientas prestadas"
        icono={<Wrench className="text-primary size-5" />}
        a="/inventario?tab=prestadas"
      >
        {prestadas.isPending ? (
          <Cargando filas={2} />
        ) : prestadas.error ? (
          <ErrorCarga error={prestadas.error} />
        ) : prestadas.data.length === 0 ? (
          <Vacio>Todas las herramientas están en el taller.</Vacio>
        ) : (
          <ul className="divide-y">
            {prestadas.data.slice(0, 5).map((p) => (
              <li key={`${p.empleado_id}-${p.articulo_id}`} className="py-2">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-medium">
                    {nombreCompleto({ ...p, nombre: p.articulo })}
                  </span>
                  <span className="tabular-nums">{formatearCantidad(p.cantidad, p.unidad)}</span>
                </div>
                <p className="text-muted-foreground text-sm">
                  {p.empleado}
                  {p.ultima_salida && ` · desde ${formatearFecha(p.ultima_salida)}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <div className="md:col-span-2">
        <Tarjeta titulo="Últimos movimientos" a="/movimientos">
          {ultimos.isPending ? (
            <Cargando />
          ) : ultimos.error ? (
            <ErrorCarga error={ultimos.error} />
          ) : ultimos.data.length === 0 ? (
            <Vacio>Aún no hay movimientos.</Vacio>
          ) : (
            <ul className="divide-y">
              {ultimos.data.map((m) => (
                <FilaMovimiento key={m.id} m={m} />
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  )
}
