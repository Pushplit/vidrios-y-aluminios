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

/** Quita espacios al inicio/fin y deja uno solo entre palabras. */
export function limpiarTexto(s: string) {
  return s.replace(/\s+/g, ' ').trim()
}

export type Luz = 'rojo' | 'amarillo' | 'verde' | 'gris'

/** Hasta este múltiplo del mínimo el stock se considera "cerca del mínimo" (amarillo). */
export const MARGEN_AMARILLO = 1.5

/**
 * Semáforo de stock: rojo = en o bajo el mínimo (o negativo), amarillo = cerca del
 * mínimo, verde = bien surtido, gris = sin mínimo definido.
 */
export function semaforo(stock: number | null, minimo: number | null): Luz {
  const s = stock ?? 0
  const m = minimo ?? 0
  if (s < 0) return 'rojo'
  if (m <= 0) return 'gris'
  if (s <= m) return 'rojo'
  if (s <= m * MARGEN_AMARILLO) return 'amarillo'
  return 'verde'
}

type ConVariante = {
  medida1?: string | null
  medida2?: string | null
  medida3?: string | null
  marca?: string | null
}

/** Medidas de un artículo: "1/4 × 2". Vacío si no tiene. */
export function medidas(a: ConVariante) {
  return [a.medida1, a.medida2, a.medida3].filter(Boolean).join(' × ')
}

/** Lo que distingue a artículos con el mismo nombre: "1/4 × 2 · Truper". */
export function variante(a: ConVariante) {
  return [medidas(a), a.marca].filter(Boolean).join(' · ')
}

/** Nombre con medidas y marca: "Tornillo pija · 1/4 × 2 · Truper". */
export function nombreCompleto(a: ConVariante & { nombre?: string | null }) {
  return [a.nombre, variante(a)].filter(Boolean).join(' · ')
}

const k = (v: string | null | undefined) => (v ?? '').trim().toLowerCase()

/** Mismo herraje sin importar la marca (nombre + medidas), para agrupar. */
export function claveProducto(a: ConVariante & { nombre?: string | null }) {
  return [a.nombre, a.medida1, a.medida2, a.medida3].map(k).join('|')
}

/** Identidad del artículo: nombre + medidas + marca (no se puede repetir). */
export function claveArticulo(a: ConVariante & { nombre?: string | null }) {
  return `${claveProducto(a)}|${k(a.marca)}`
}
