import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Campo, DialogoFormulario, FilaCatalogo, PaginaCatalogo } from '@/components/Catalogo'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useEmpleados, useGuardar } from '@/lib/consultas'
import { mensajeError } from '@/lib/formato'
import type { Empleado } from '@/lib/supabase'

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre'),
  activo: z.boolean(),
})
type Valores = z.infer<typeof esquema>

export function Empleados() {
  const empleados = useEmpleados()
  const guardar = useGuardar('empleados')
  const [editando, setEditando] = useState<Empleado | 'nuevo' | null>(null)
  const form = useForm<Valores>({ resolver: zodResolver(esquema) })

  function abrir(e: Empleado | 'nuevo') {
    form.reset(e === 'nuevo' ? { nombre: '', activo: true } : { nombre: e.nombre, activo: e.activo })
    setEditando(e)
  }

  const enviar = form.handleSubmit(async (valores) => {
    try {
      await guardar.mutateAsync({
        id: editando === 'nuevo' ? undefined : editando?.id,
        valores,
      })
      toast.success('Trabajador guardado')
      setEditando(null)
    } catch (err) {
      toast.error('No se pudo guardar', { description: mensajeError(err) })
    }
  })

  return (
    <>
      <PaginaCatalogo
        titulo="Trabajadores"
        consulta={empleados}
        vacio="Aún no hay trabajadores."
        onAgregar={() => abrir('nuevo')}
        claveFila={(e) => e.id}
        buscar={(e) => [e.nombre]}
        placeholderBuscar="Buscar trabajador…"
        fila={(e) => (
          <FilaCatalogo
            onClick={() => abrir(e)}
            titulo={e.nombre}
            inactivo={!e.activo}
            derecha={!e.activo && <Badge variant="outline">Inactivo</Badge>}
          />
        )}
      />
      <DialogoFormulario
        abierto={editando !== null}
        onCerrar={() => setEditando(null)}
        titulo={editando === 'nuevo' ? 'Nuevo trabajador' : 'Editar trabajador'}
        descripcion="Los trabajadores no necesitan cuenta: el encargado registra por ellos."
        onEnviar={enviar}
        guardando={guardar.isPending}
      >
        <Campo id="nombre" etiqueta="Nombre" error={form.formState.errors.nombre?.message}>
          <Input id="nombre" className="h-11" {...form.register('nombre')} />
        </Campo>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...form.register('activo')} />
          Activo (aparece al registrar movimientos)
        </label>
      </DialogoFormulario>
    </>
  )
}
