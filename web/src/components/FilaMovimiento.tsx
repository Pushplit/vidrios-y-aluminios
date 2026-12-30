import { ArrowDownLeft, ArrowUpRight, Undo2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import type { Movimiento } from '@/lib/consultas'
import { ETIQUETA_TIPO, formatearCantidad, formatearFecha, nombreCompleto, signo } from '@/lib/formato'
import { cn } from '@/lib/utils'

const ICONO = {
  entrada: ArrowDownLeft,
  salida: ArrowUpRight,
  devolucion: Undo2,
} as const

export function FilaMovimiento({ m, accion }: { m: Movimiento; accion?: ReactNode }) {
  const tipo = m.tipo as keyof typeof ICONO
  const Icono = ICONO[tipo]
  const cancelado = m.estatus === 'cancelado'
  const s = signo(m.tipo)

  return (
    <li className={cn('flex items-center gap-3 py-3', cancelado && 'opacity-60')}>
      <div
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          s < 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700',
        )}
        aria-hidden
      >
        <Icono className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate font-medium', cancelado && 'line-through')}>
          {m.articulo && nombreCompleto(m.articulo)}
        </p>
        <p className="text-muted-foreground truncate text-sm">
          {ETIQUETA_TIPO[tipo]}
          {m.empleado && ` · ${m.empleado.nombre}`}
          {m.obra && ` · ${m.obra.codigo}`}
        </p>
        <p className="text-muted-foreground text-xs">{formatearFecha(m.fecha)}</p>
        {cancelado && (
          <p className="text-destructive text-xs">Cancelado: {m.motivo_cancelacion}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1">
        <span
          className={cn(
            'font-semibold tabular-nums',
            s < 0 ? 'text-amber-700' : 'text-emerald-700',
          )}
        >
          {s < 0 ? '−' : '+'}
          {formatearCantidad(m.cantidad, m.articulo?.unidad)}
        </span>
        {cancelado && <Badge variant="outline">Cancelado</Badge>}
        {accion}
      </div>
    </li>
  )
}
