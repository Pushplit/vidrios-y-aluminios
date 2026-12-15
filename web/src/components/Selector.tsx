import { Check, ChevronsUpDown, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export type Opcion = {
  valor: number
  etiqueta: string
  detalle?: string
  /** Texto extra para la búsqueda (código, cliente…). */
  buscar?: string
}

type Props = {
  id?: string
  opciones: Opcion[]
  valor: number | null
  onCambio: (valor: number | null) => void
  placeholder: string
  textoVacio?: string
  permitirQuitar?: boolean
  invalido?: boolean
}

/** Lista desplegable con buscador, cómoda en celular y computadora. */
export function Selector({
  id,
  opciones,
  valor,
  onCambio,
  placeholder,
  textoVacio = 'Sin resultados',
  permitirQuitar,
  invalido,
}: Props) {
  const [abierto, setAbierto] = useState(false)
  const actual = opciones.find((o) => o.valor === valor)

  return (
    <div className="flex gap-2">
      <Popover open={abierto} onOpenChange={setAbierto}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={abierto}
            aria-invalid={invalido || undefined}
            className="h-12 min-w-0 flex-1 justify-between text-base font-normal"
          >
            {actual ? (
              <span className="truncate text-left">
                {actual.etiqueta}
                {actual.detalle && (
                  <span className="text-muted-foreground ml-2 text-sm">{actual.detalle}</span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
          <Command>
            <CommandInput placeholder="Buscar…" className="h-11" />
            <CommandList>
              <CommandEmpty>{textoVacio}</CommandEmpty>
              <CommandGroup>
                {opciones.map((o) => (
                  <CommandItem
                    key={o.valor}
                    value={`${o.etiqueta} ${o.detalle ?? ''} ${o.buscar ?? ''} #${o.valor}`}
                    onSelect={() => {
                      onCambio(o.valor)
                      setAbierto(false)
                    }}
                    className="py-2.5"
                  >
                    <Check className={cn(o.valor === valor ? 'opacity-100' : 'opacity-0')} />
                    <span className="truncate">{o.etiqueta}</span>
                    {o.detalle && (
                      <span className="text-muted-foreground ml-auto text-xs">{o.detalle}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {permitirQuitar && valor !== null && (
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="size-12"
          onClick={() => onCambio(null)}
          aria-label="Quitar selección"
        >
          <X />
        </Button>
      )}
    </div>
  )
}
