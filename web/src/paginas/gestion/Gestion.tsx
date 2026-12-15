import { Building2, ChevronRight, HardHat, Package, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Encabezado } from '@/components/Estados'
import { Card } from '@/components/ui/card'
import { useAuth } from '@/lib/auth'

type Opcion = { a: string; titulo: string; detalle: string; Icono: LucideIcon; soloAdmin?: boolean }

const OPCIONES: Opcion[] = [
  {
    a: '/gestion/articulos',
    titulo: 'Artículos',
    detalle: 'Herrajes y herramientas',
    Icono: Package,
    soloAdmin: true,
  },
  {
    a: '/gestion/empleados',
    titulo: 'Trabajadores',
    detalle: 'Quién se lleva el material',
    Icono: HardHat,
    soloAdmin: true,
  },
  { a: '/gestion/obras', titulo: 'Obras', detalle: 'Rastrea el material por obra', Icono: Building2 },
  { a: '/gestion/clientes', titulo: 'Clientes', detalle: 'Para quién es cada obra', Icono: Users },
]

export function Gestion() {
  const { esAdmin } = useAuth()
  return (
    <div>
      <Encabezado titulo="Gestión" />
      <div className="grid gap-3 sm:grid-cols-2">
        {OPCIONES.filter((o) => esAdmin || !o.soloAdmin).map(({ a, titulo, detalle, Icono }) => (
          <Link key={a} to={a}>
            <Card className="hover:border-primary flex-row items-center gap-4 px-4 py-4 transition-colors">
              <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-lg">
                <Icono className="size-6" />
              </div>
              <div className="flex-1">
                <p className="font-medium">{titulo}</p>
                <p className="text-muted-foreground text-sm">{detalle}</p>
              </div>
              <ChevronRight className="text-muted-foreground size-5" />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
