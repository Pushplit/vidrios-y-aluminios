import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Campo, DialogoFormulario, FilaCatalogo, PaginaCatalogo } from '@/components/Catalogo'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useClientes, useGuardar } from '@/lib/consultas'
import { mensajeError } from '@/lib/formato'
import type { Cliente } from '@/lib/supabase'

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre'),
  telefono: z.string().trim(),
  notas: z.string().trim(),
  activo: z.boolean(),
})
type Valores = z.infer<typeof esquema>

export function Clientes() {
  const clientes = useClientes()
  const guardar = useGuardar('clientes')
  const [editando, setEditando] = useState<Cliente | 'nuevo' | null>(null)
  const form = useForm<Valores>({ resolver: zodResolver(esquema) })

  function abrir(c: Cliente | 'nuevo') {
    form.reset(
      c === 'nuevo'
        ? { nombre: '', telefono: '', notas: '', activo: true }
        : { nombre: c.nombre, telefono: c.telefono ?? '', notas: c.notas ?? '', activo: c.activo },
    )
    setEditando(c)
  }

  const enviar = form.handleSubmit(async (v) => {
    try {
      await guardar.mutateAsync({
        id: editando === 'nuevo' ? undefined : editando?.id,
        valores: { ...v, telefono: v.telefono || null, notas: v.notas || null },
      })
      toast.success('Cliente guardado')
      setEditando(null)
    } catch (err) {
      toast.error('No se pudo guardar', { description: mensajeError(err) })
    }
  })

  return (
    <>
      <PaginaCatalogo
        titulo="Clientes"
        consulta={clientes}
        vacio="Aún no hay clientes."
        onAgregar={() => abrir('nuevo')}
        claveFila={(c) => c.id}
        buscar={(c) => [c.nombre, c.telefono, c.notas]}
        placeholderBuscar="Buscar por nombre o teléfono…"
        fila={(c) => (
          <FilaCatalogo
            onClick={() => abrir(c)}
            titulo={c.nombre}
            detalle={c.telefono}
            inactivo={!c.activo}
            derecha={!c.activo && <Badge variant="outline">Inactivo</Badge>}
          />
        )}
      />
      <DialogoFormulario
        abierto={editando !== null}
        onCerrar={() => setEditando(null)}
        titulo={editando === 'nuevo' ? 'Nuevo cliente' : 'Editar cliente'}
        onEnviar={enviar}
        guardando={guardar.isPending}
      >
        <Campo id="nombre" etiqueta="Nombre" error={form.formState.errors.nombre?.message}>
          <Input id="nombre" className="h-11" {...form.register('nombre')} />
        </Campo>
        <Campo id="telefono" etiqueta="Teléfono" opcional>
          <Input id="telefono" type="tel" className="h-11" {...form.register('telefono')} />
        </Campo>
        <Campo id="notas" etiqueta="Notas" opcional>
          <Textarea id="notas" {...form.register('notas')} />
        </Campo>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...form.register('activo')} />
          Activo
        </label>
      </DialogoFormulario>
    </>
  )
}
