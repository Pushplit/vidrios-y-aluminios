import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase, type TipoMovimiento, type Tablas } from './supabase'

/** Lanza el error de Supabase para que TanStack Query lo maneje. */
function datos<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error
  return data as T
}

// ---------- Lecturas ----------

/** Supabase entrega como máximo 1,000 filas por consulta: pide páginas hasta traerlas todas. */
async function todas<T>(
  pagina: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const res: T[] = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await pagina(desde, desde + 999)
    if (error) throw error
    res.push(...(data ?? []))
    if (!data || data.length < 1000) return res
  }
}

export function useExistencias() {
  return useQuery({
    queryKey: ['existencias'],
    queryFn: () =>
      todas((d, h) =>
        supabase.from('existencias').select('*').eq('activo', true).order('nombre').order('id').range(d, h),
      ),
  })
}

export function useAlertas() {
  return useQuery({
    queryKey: ['alertas'],
    queryFn: async () => datos(await supabase.from('alertas_stock').select('*').order('stock')),
  })
}

export function useHerramientasPrestadas() {
  return useQuery({
    queryKey: ['herramientas_prestadas'],
    queryFn: async () =>
      datos(
        await supabase
          .from('herramientas_prestadas')
          .select('*')
          .order('ultima_salida', { ascending: false }),
      ),
  })
}

export const SELECT_MOVIMIENTO = `
  id, tipo, cantidad, fecha, estatus, motivo_cancelacion,
  articulo:articulos(id, codigo, nombre, unidad, tipo, medida1, medida2, medida3, marca),
  empleado:empleados(id, nombre),
  obra:obras(id, codigo, nombre)
` as const

export type FiltrosMovimientos = {
  desde?: string
  hasta?: string
  empleadoId?: number
  articuloId?: number
  obraId?: number
  incluirCancelados?: boolean
  limite?: number
}

/** Movimientos con los filtros aplicados, del más reciente al más antiguo (sin límite). */
function consultaMovimientos(f: FiltrosMovimientos) {
  let q = supabase
    .from('movimientos')
    .select(SELECT_MOVIMIENTO)
    .order('fecha', { ascending: false })
    .order('id', { ascending: false })
  if (!f.incluirCancelados) q = q.eq('estatus', 'activo')
  // Fechas en hora local del navegador.
  if (f.desde) q = q.gte('fecha', new Date(`${f.desde}T00:00:00`).toISOString())
  if (f.hasta) {
    const fin = new Date(`${f.hasta}T00:00:00`)
    fin.setDate(fin.getDate() + 1)
    q = q.lt('fecha', fin.toISOString())
  }
  if (f.empleadoId) q = q.eq('empleado_id', f.empleadoId)
  if (f.articuloId) q = q.eq('articulo_id', f.articuloId)
  if (f.obraId) q = q.eq('obra_id', f.obraId)
  return q
}

export function useMovimientos(f: FiltrosMovimientos = {}) {
  return useQuery({
    queryKey: ['movimientos', f],
    queryFn: async () => datos(await consultaMovimientos(f).limit(f.limite ?? 200)),
  })
}

/** Todos los movimientos con esos filtros (no solo los 200 de la pantalla), para exportar. */
export function todosLosMovimientos(f: FiltrosMovimientos) {
  return todas((d, h) => consultaMovimientos(f).range(d, h))
}

export type Movimiento = NonNullable<ReturnType<typeof useMovimientos>['data']>[number]

export function useEmpleados({ soloActivos = false } = {}) {
  return useQuery({
    queryKey: ['empleados', { soloActivos }],
    queryFn: async () => {
      let q = supabase.from('empleados').select('*').order('nombre')
      if (soloActivos) q = q.eq('activo', true)
      return datos(await q)
    },
  })
}

export function useArticulos({ soloActivos = false } = {}) {
  return useQuery({
    queryKey: ['articulos', { soloActivos }],
    queryFn: () =>
      todas((d, h) => {
        let q = supabase.from('articulos').select('*')
        if (soloActivos) q = q.eq('activo', true)
        return q.order('nombre').order('id').range(d, h)
      }),
  })
}

export function useClientes() {
  return useQuery({
    queryKey: ['clientes'],
    queryFn: async () => datos(await supabase.from('clientes').select('*').order('nombre')),
  })
}

export function useObras({ soloAbiertas = false } = {}) {
  return useQuery({
    queryKey: ['obras', { soloAbiertas }],
    queryFn: async () => {
      let q = supabase
        .from('obras')
        .select('*, cliente:clientes(id, nombre)')
        .order('creada_en', { ascending: false })
      if (soloAbiertas) q = q.eq('estatus', 'abierta')
      return datos(await q)
    },
  })
}

export type ObraConCliente = NonNullable<ReturnType<typeof useObras>['data']>[number]

// ---------- Escrituras ----------

/** Tras cualquier movimiento cambian stock, alertas, préstamos y consumos. */
function invalidarInventario(qc: ReturnType<typeof useQueryClient>) {
  for (const key of ['movimientos', 'existencias', 'alertas', 'herramientas_prestadas']) {
    qc.invalidateQueries({ queryKey: [key] })
  }
}

export type NuevoMovimiento = {
  tipo: TipoMovimiento
  articulo_id: number
  empleado_id: number | null
  obra_id: number | null
  cantidad: number
}

export function useRegistrarMovimiento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (m: NuevoMovimiento) =>
      datos(await supabase.from('movimientos').insert(m).select('id').single()),
    onSuccess: () => invalidarInventario(qc),
  })
}

export function useCancelarMovimiento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, motivo }: { id: number; motivo: string }) => {
      const { error } = await supabase.rpc('cancelar_movimiento', { p_id: id, p_motivo: motivo })
      if (error) throw error
    },
    onSuccess: () => invalidarInventario(qc),
  })
}

type TablaEditable = 'empleados' | 'articulos' | 'clientes' | 'obras'

/** Alta o edición genérica para los catálogos. */
export function useGuardar<T extends TablaEditable>(tabla: T) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, valores }: { id?: number; valores: Tablas[T]['Insert'] }) => {
      // TypeScript no puede seguir el tipo con `tabla` genérica; las cuatro tablas
      // tienen `id: number`, así que se trata como una de ellas. Los valores ya
      // vienen tipados por `Tablas[T]['Insert']` en la firma.
      const t = supabase.from(tabla as 'empleados')
      const q = id ? t.update(valores as never).eq('id', id) : t.insert(valores as never)
      const { data, error } = await q.select('id').single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [tabla] })
      invalidarInventario(qc)
    },
  })
}

/** Sin `tipo`/`unidad`, un artículo nuevo queda como herraje / pieza. */
export type FilaImportacion = Omit<Tablas['articulos']['Insert'], 'tipo'> & {
  tipo?: string
  stock_inicial: number | null
}
export type ResultadoImportacion = { nuevos: number; actualizados: number; entradas: number }

/**
 * Alta o actualización masiva de artículos (todo o nada); el código decide si es
 * nuevo o existente. A los nuevos con stock_inicial se les registra una entrada.
 */
export function useImportarArticulos() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (filas: FilaImportacion[]) => {
      const { data, error } = await supabase.rpc('importar_articulos', { p_filas: filas })
      if (error) throw error
      return data as ResultadoImportacion
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['articulos'] })
      invalidarInventario(qc)
    },
  })
}
