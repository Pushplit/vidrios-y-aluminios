import { ArrowLeft, Plus, Search, X } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Cargando, ErrorCarga, Vacio } from '@/components/Estados'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** Minúsculas y sin acentos, para comparar búsquedas. */
const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Marco común de las pantallas de catálogo (lista + botón Agregar). */
export function PaginaCatalogo<T>({
  titulo,
  consulta,
  vacio,
  onAgregar,
  textoAgregar = 'Agregar',
  fila,
  claveFila,
  extra,
  buscar,
  placeholderBuscar = 'Buscar…',
}: {
  titulo: string
  consulta: { isPending: boolean; error: unknown; data: T[] | undefined }
  vacio: string
  onAgregar?: () => void
  textoAgregar?: string
  fila: (item: T) => ReactNode
  claveFila: (item: T) => number
  extra?: ReactNode
  /** Textos de cada registro en los que busca el buscador; sin esto no hay buscador. */
  buscar?: (item: T) => (string | null | undefined)[]
  placeholderBuscar?: string
}) {
  const [texto, setTexto] = useState('')
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean)
  // Cada palabra debe aparecer en algún campo, en cualquier orden.
  const visibles =
    buscar && palabras.length
      ? consulta.data?.filter((item) => {
          const t = normalizar(buscar(item).filter(Boolean).join(' '))
          return palabras.every((p) => t.includes(p))
        })
      : consulta.data

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button asChild variant="ghost" size="icon-lg" aria-label="Volver a Gestión">
            <Link to="/gestion">
              <ArrowLeft />
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">{titulo}</h1>
        </div>
        {onAgregar && (
          <Button onClick={onAgregar} className="h-10">
            <Plus /> {textoAgregar}
          </Button>
        )}
      </div>
      {extra}
      {buscar && !!consulta.data?.length && (
        <div className="relative mb-3">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={placeholderBuscar}
            aria-label={placeholderBuscar}
            className="h-11 pr-10 pl-9"
          />
          {texto && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-1/2 right-1 -translate-y-1/2"
              aria-label="Borrar búsqueda"
              onClick={() => setTexto('')}
            >
              <X />
            </Button>
          )}
          {palabras.length > 0 && (
            <p className="text-muted-foreground mt-1 text-xs">
              {visibles?.length ?? 0} de {consulta.data.length}
            </p>
          )}
        </div>
      )}
      <Card>
        <CardContent>
          {consulta.isPending ? (
            <Cargando filas={5} />
          ) : consulta.error ? (
            <ErrorCarga error={consulta.error} />
          ) : !consulta.data?.length ? (
            <Vacio>{vacio}</Vacio>
          ) : !visibles?.length ? (
            <Vacio>Nada coincide con “{texto.trim()}”.</Vacio>
          ) : (
            <ul className="divide-y">
              {visibles.map((item) => (
                <li key={claveFila(item)}>{fila(item)}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/** Diálogo con formulario para crear o editar un registro. */
export function DialogoFormulario({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  onEnviar,
  guardando,
  children,
}: {
  abierto: boolean
  onCerrar: () => void
  titulo: string
  descripcion?: string
  onEnviar: () => void
  guardando: boolean
  children: ReactNode
}) {
  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onEnviar()
          }}
          className="space-y-4"
          noValidate
        >
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            {descripcion && <DialogDescription>{descripcion}</DialogDescription>}
          </DialogHeader>
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Etiqueta + control + mensaje de error. */
export function Campo({
  id,
  etiqueta,
  error,
  opcional,
  children,
}: {
  id: string
  etiqueta: string
  error?: string
  opcional?: boolean
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {etiqueta}
        {opcional && <span className="text-muted-foreground font-normal"> (opcional)</span>}
      </Label>
      {children}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  )
}

/** Fila clicable de un catálogo. */
export function FilaCatalogo({
  onClick,
  titulo,
  detalle,
  derecha,
  inactivo,
}: {
  onClick?: () => void
  titulo: ReactNode
  detalle?: ReactNode
  derecha?: ReactNode
  inactivo?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 rounded-md px-1 py-3 text-left disabled:hover:bg-transparent"
    >
      <div className={inactivo ? 'min-w-0 opacity-50' : 'min-w-0'}>
        <p className="truncate font-medium">{titulo}</p>
        {detalle && <p className="text-muted-foreground truncate text-sm">{detalle}</p>}
      </div>
      {derecha}
    </button>
  )
}
