import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en .env.local')
}

export const supabase = createClient<Database>(url, key)

export type Tablas = Database['public']['Tables']
export type Vistas = Database['public']['Views']

export type Articulo = Tablas['articulos']['Row']
export type Empleado = Tablas['empleados']['Row']
export type Cliente = Tablas['clientes']['Row']
export type Obra = Tablas['obras']['Row']
export type Existencia = Vistas['existencias']['Row']
export type HerramientaPrestada = Vistas['herramientas_prestadas']['Row']

export type TipoMovimiento = 'entrada' | 'salida' | 'devolucion'
export type TipoArticulo = 'herraje' | 'herramienta'
export const UNIDADES = ['pieza', 'metro', 'caja', 'juego', 'rollo', 'kg', 'litro'] as const
