import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'

type Rol = 'admin' | 'encargado'

type AuthState = {
  cargando: boolean
  session: Session | null
  rol: Rol | null
  esAdmin: boolean
  cerrarSesion: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [rol, setRol] = useState<Rol | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setCargando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      setSession(nueva)
      if (!nueva) {
        setRol(null)
        setCargando(false)
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let vigente = true
    supabase
      .from('perfiles')
      .select('rol')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!vigente) return
        setRol((data?.rol as Rol | undefined) ?? null)
        setCargando(false)
      })
    return () => {
      vigente = false
    }
  }, [userId])

  const value: AuthState = {
    cargando,
    session,
    rol,
    esAdmin: rol === 'admin',
    cerrarSesion: async () => {
      await supabase.auth.signOut()
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
