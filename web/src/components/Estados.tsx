import { AlertCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { mensajeError } from '@/lib/formato'

export function Cargando({ filas = 3 }: { filas?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  )
}

export function ErrorCarga({ error }: { error: unknown }) {
  return (
    <div className="text-destructive flex items-center gap-2 rounded-lg border p-3 text-sm">
      <AlertCircle className="size-4 shrink-0" />
      {mensajeError(error)}
    </div>
  )
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground py-6 text-center text-sm">{children}</p>
}

export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h1 className="text-xl font-semibold">{titulo}</h1>
      {children}
    </div>
  )
}
