import Papa from 'papaparse'

type Valor = string | number | null | undefined

/** Fecha local "2026-12-30 14:05": Excel la reconoce como fecha y hora. */
export function fechaParaCsv(iso: string) {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Fecha de hoy para el nombre del archivo: "2026-12-30". */
export function hoyParaArchivo() {
  return fechaParaCsv(new Date().toISOString()).slice(0, 10)
}

/**
 * Descarga un CSV que Excel abre bien (UTF-8 con BOM: acentos y ñ correctos).
 * escapeFormulae: un texto que empiece con = + - @ no se ejecuta como fórmula al abrirlo.
 */
export function descargarCsv(nombreArchivo: string, filas: Record<string, Valor>[]) {
  const csv = Papa.unparse(filas, { escapeFormulae: true })
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  a.click()
  URL.revokeObjectURL(url)
}
