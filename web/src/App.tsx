import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router'
import { AppLayout } from '@/components/AppLayout'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider, useAuth } from '@/lib/auth'
import { Articulos } from '@/paginas/gestion/Articulos'
import { Clientes } from '@/paginas/gestion/Clientes'
import { Empleados } from '@/paginas/gestion/Empleados'
import { Gestion } from '@/paginas/gestion/Gestion'
import { Obras } from '@/paginas/gestion/Obras'
import { Inicio } from '@/paginas/Inicio'
import { Inventario } from '@/paginas/Inventario'
import { Login } from '@/paginas/Login'
import { Movimientos } from '@/paginas/Movimientos'
import { Registrar } from '@/paginas/Registrar'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
})

function PantallaCarga() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="border-primary size-8 animate-spin rounded-full border-4 border-t-transparent" />
    </div>
  )
}

/** Exige sesión iniciada. */
function ConSesion() {
  const { cargando, session } = useAuth()
  if (cargando) return <PantallaCarga />
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}

/** Exige rol admin (la base de datos también lo exige; esto solo evita pantallas inútiles). */
function SoloAdmin({ children }: { children: ReactNode }) {
  const { esAdmin } = useAuth()
  return esAdmin ? children : <Navigate to="/gestion" replace />
}

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <ConSesion />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Inicio /> },
          { path: 'registrar', element: <Registrar /> },
          { path: 'movimientos', element: <Movimientos /> },
          { path: 'inventario', element: <Inventario /> },
          { path: 'gestion', element: <Gestion /> },
          { path: 'gestion/obras', element: <Obras /> },
          { path: 'gestion/clientes', element: <Clientes /> },
          {
            path: 'gestion/articulos',
            element: (
              <SoloAdmin>
                <Articulos />
              </SoloAdmin>
            ),
          },
          {
            path: 'gestion/empleados',
            element: (
              <SoloAdmin>
                <Empleados />
              </SoloAdmin>
            ),
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
        <Toaster richColors position="top-center" />
      </AuthProvider>
    </QueryClientProvider>
  )
}
