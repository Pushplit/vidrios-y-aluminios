import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Selector } from '@/components/Selector'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useClientes, useGuardar } from '@/lib/consultas'
import { mensajeError } from '@/lib/formato'

/** Alta rápida de una obra desde la pantalla de registro. */
export function NuevaObraDialog({ onCreada }: { onCreada: (id: number) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  const [clienteId, setClienteId] = useState<number | null>(null)
  const clientes = useClientes()
  const guardar = useGuardar('obras')

  async function crear(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) return
    try {
      const { id } = await guardar.mutateAsync({
        valores: {
          nombre: nombre.trim(),
          cliente_id: clienteId,
          ...(codigo.trim() && { codigo: codigo.trim() }),
        },
      })
      toast.success('Obra creada')
      onCreada(id)
      setAbierto(false)
      setNombre('')
      setCodigo('')
      setClienteId(null)
    } catch (err) {
      toast.error('No se pudo crear la obra', { description: mensajeError(err) })
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger asChild>
        <Button type="button" variant="link" size="sm" className="h-auto p-0">
          <Plus /> Nueva obra
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={crear} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Nueva obra</DialogTitle>
            <DialogDescription>El código se genera solo si lo dejas vacío.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="obra-nombre">Nombre</Label>
            <Input
              id="obra-nombre"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Canceles de baño, Torre Norte"
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="obra-codigo">
              Código <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input
              id="obra-codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Automático: OB-0001…"
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="obra-cliente">
              Cliente <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Selector
              id="obra-cliente"
              opciones={(clientes.data ?? [])
                .filter((c) => c.activo)
                .map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
              valor={clienteId}
              onCambio={setClienteId}
              placeholder="Sin cliente"
              permitirQuitar
            />
          </div>
          <DialogFooter>
            <Button type="submit" className="h-11" disabled={guardar.isPending || !nombre.trim()}>
              {guardar.isPending ? 'Guardando…' : 'Crear obra'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
