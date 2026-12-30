import type { Luz } from '@/lib/formato'
import { cn } from '@/lib/utils'

export const COLOR_LUZ: Record<Luz, string> = {
  rojo: 'bg-red-500',
  amarillo: 'bg-amber-400',
  verde: 'bg-emerald-500',
  gris: 'bg-muted-foreground/30',
}

export const TEXTO_LUZ: Record<Luz, string> = {
  rojo: 'En o bajo el mínimo',
  amarillo: 'Cerca del mínimo',
  verde: 'Bien surtido',
  gris: 'Sin mínimo definido',
}

/** Punto de color del semáforo de stock. */
export function Semaforo({ luz, className }: { luz: Luz; className?: string }) {
  return (
    <span
      role="img"
      aria-label={TEXTO_LUZ[luz]}
      title={TEXTO_LUZ[luz]}
      className={cn('inline-block size-3 shrink-0 rounded-full', COLOR_LUZ[luz], className)}
    />
  )
}
