import { Check, ChevronsUpDown, Plus, X } from 'lucide-react'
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
import { limpiarTexto } from '@/lib/formato'
import { cn } from '@/lib/utils'

type Props = {
  id?: string
  /** Valores para elegir (ya sin repetir). */
  opciones: string[]
  valor: string
  onCambio: (valor: string) => void
  placeholder: string
}

/**
 * Lista desplegable de textos con buscador. Si lo escrito no está en la lista,
 * ofrece agregarlo como valor nuevo.
 */
export function SelectorTexto({ id, opciones, valor, onCambio, placeholder }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const nuevo = limpiarTexto(busqueda)
  const existe = opciones.some((o) => o.toLowerCase() === nuevo.toLowerCase())

  function elegir(v: string) {
    onCambio(v)
    setAbierto(false)
    setBusqueda('')
  }

  return (
    <div className="flex gap-2">
      <Popover
        open={abierto}
        onOpenChange={(o) => {
          setAbierto(o)
          if (!o) setBusqueda('')
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={abierto}
            className="h-11 min-w-0 flex-1 justify-between font-normal"
          >
            {valor ? (
              <span className="truncate">{valor}</span>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-56 p-0" align="start">
          <Command>
            <CommandInput
              placeholder="Buscar o escribir uno nuevo…"
              className="h-11"
              value={busqueda}
              onValueChange={setBusqueda}
            />
            <CommandList>
              <CommandEmpty>{nuevo ? 'No está en la lista' : 'Aún no hay opciones'}</CommandEmpty>
              {nuevo && !existe && (
                <CommandGroup>
                  {/* value con el texto buscado para que cmdk no lo filtre */}
                  <CommandItem value={busqueda} onSelect={() => elegir(nuevo)} className="py-2.5">
                    <Plus />
                    Agregar “{nuevo}”
                  </CommandItem>
                </CommandGroup>
              )}
              <CommandGroup>
                {opciones.map((o) => (
                  <CommandItem key={o} value={o} onSelect={() => elegir(o)} className="py-2.5">
                    <Check className={cn(o === valor ? 'opacity-100' : 'opacity-0')} />
                    <span className="truncate">{o}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {valor && (
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="size-11"
          onClick={() => onCambio('')}
          aria-label="Quitar selección"
        >
          <X />
        </Button>
      )}
    </div>
  )
}
