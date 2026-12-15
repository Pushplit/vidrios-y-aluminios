const fechaHora = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const numero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })

export function formatearFecha(iso: string) {
  return fechaHora.format(new Date(iso))
}

export function formatearCantidad(valor: number | null | undefined, unidad?: string | null) {
  const n = numero.format(valor ?? 0)
  if (!unidad || unidad === 'pieza') return `${n} pza`
  return `${n} ${unidad}`
}

export const ETIQUETA_TIPO = {
  entrada: 'Entrada',
  salida: 'Salida',
  devolucion: 'Devolución',
} as const

/** Signo con que un movimiento afecta al stock. */
export function signo(tipo: string) {
  return tipo === 'salida' ? -1 : 1
}

/** Fecha local YYYY-MM-DD (para inputs type="date"). */
export function hoyISO() {
  const d = new Date()
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 10)
}

/** Convierte un error de Supabase en un mensaje legible. */
export function mensajeError(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = String((error as { message: string }).message)
    if (msg.includes('duplicate key')) return 'Ya existe un registro con ese código o nombre.'
    if (msg.includes('permission denied') || msg.includes('row-level security'))
      return 'No tienes permiso para hacer esto.'
    return msg
  }
  return 'Ocurrió un error inesperado.'
}
