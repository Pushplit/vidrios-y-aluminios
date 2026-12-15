import {
  ArrowLeftRight,
  Boxes,
  CircleUser,
  House,
  LogOut,
  Plus,
  Settings2,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

type Item = { a: string; texto: string; Icono: LucideIcon }

const IZQUIERDA: Item[] = [
  { a: '/', texto: 'Inicio', Icono: House },
  { a: '/movimientos', texto: 'Movimientos', Icono: ArrowLeftRight },
]
const DERECHA: Item[] = [
  { a: '/inventario', texto: 'Inventario', Icono: Boxes },
  { a: '/gestion', texto: 'Gestión', Icono: Settings2 },
]

function MenuUsuario() {
  const { session, esAdmin, cerrarSesion } = useAuth()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label="Menú de usuario">
          <CircleUser className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{session?.user.email}</p>
          <p className="text-muted-foreground text-xs">{esAdmin ? 'Administrador' : 'Encargado'}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => cerrarSesion()}>
          <LogOut /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="size-7" />
      <span className="leading-tight font-semibold">Vidrios y Aluminios</span>
    </div>
  )
}

function EnlaceInferior({ a, texto, Icono }: Item) {
  return (
    <NavLink
      to={a}
      end={a === '/'}
      className={({ isActive }) =>
        cn(
          'flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px]',
          isActive ? 'text-primary font-medium' : 'text-muted-foreground',
        )
      }
    >
      <Icono className="size-6" />
      {texto}
    </NavLink>
  )
}

function EnlaceLateral({ a, texto, Icono }: Item) {
  return (
    <NavLink
      to={a}
      end={a === '/'}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm',
          isActive ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted',
        )
      }
    >
      <Icono className="size-5" />
      {texto}
    </NavLink>
  )
}

export function AppLayout() {
  return (
    <div className="bg-muted/40 min-h-dvh md:flex">
      {/* Barra lateral (computadora) */}
      <aside className="bg-background sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 border-r p-4 md:flex">
        <Logo />
        <Button asChild size="lg" className="h-11">
          <NavLink to="/registrar">
            <Plus /> Registrar movimiento
          </NavLink>
        </Button>
        <nav className="flex flex-col gap-1">
          {[...IZQUIERDA, ...DERECHA].map((i) => (
            <EnlaceLateral key={i.a} {...i} />
          ))}
        </nav>
        <div className="mt-auto">
          <MenuUsuario />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col">
        {/* Encabezado (celular) */}
        <header className="bg-background sticky top-0 z-10 flex h-14 items-center justify-between border-b px-4 md:hidden">
          <Logo />
          <MenuUsuario />
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 p-4 pb-28 md:p-8">
          <Outlet />
        </main>

        {/* Barra inferior (celular) */}
        <nav
          className="bg-background fixed inset-x-0 bottom-0 z-10 flex items-end border-t pb-[env(safe-area-inset-bottom)] md:hidden"
          aria-label="Navegación principal"
        >
          {IZQUIERDA.map((i) => (
            <EnlaceInferior key={i.a} {...i} />
          ))}
          <NavLink
            to="/registrar"
            className="flex flex-1 flex-col items-center gap-0.5 pb-2 text-[11px] font-medium"
          >
            <span className="bg-primary text-primary-foreground -mt-5 flex size-14 items-center justify-center rounded-full shadow-lg ring-4 ring-white">
              <Plus className="size-7" />
            </span>
            Registrar
          </NavLink>
          {DERECHA.map((i) => (
            <EnlaceInferior key={i.a} {...i} />
          ))}
        </nav>
      </div>
    </div>
  )
}
