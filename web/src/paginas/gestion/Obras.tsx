import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { ListOrdered } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { Campo, DialogoFormulario, FilaCatalogo, PaginaCatalogo } from '@/components/Catalogo'
import { Cargando, ErrorCarga, Vacio } from '@/components/Estados'
import { Selector } from '@/components/Selector'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useClientes, useGuardar, useObras, type ObraConCliente } from '@/lib/consultas'
import { formatearCantidad, mensajeError, nombreCompleto } from '@/lib/formato'
import { supabase } from '@/lib/supabase'

const esquema = z.object({
  codigo: z.string().trim(),
  nombre: z.string().trim().min(1, 'Escribe el nombre'),
  cliente_id: z.number().nullable(),
  direccion: z.string().trim(),
  estatus: z.enum(['abierta', 'cerrada']),
})
type Valores = z.infer<typeof esquema>

/** Lo que se ha consumido en una obra (salidas − devoluciones). */
function ConsumoObra({ obraId }: { obraId: number }) {
  const consumo = useQuery({
    queryKey: ['movimientos', 'consumo_obra', obraId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('consumo_obras')
        .select('articulo_id, codigo, articulo, unidad, total, medida1, medida2, medida3, marca')
        .eq('obra_id', obraId)
        .order('articulo')
      if (error) throw error
      return data
    },
  })

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Material usado en esta obra</p>
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={`/movimientos?obra=${obraId}`}>
            <ListOrdered /> Ver movimientos
          </Link>
        </Button>
      </div>
      {consumo.isPending ? (
        <Cargando filas={2} />
      ) : consumo.error ? (
        <ErrorCarga error={consumo.error} />
      ) : consumo.data.length === 0 ? (
        <Vacio>Todavía no se ha registrado material para esta obra.</Vacio>
      ) : (
        <ul className="divide-y text-sm">
          {consumo.data.map((c) => (
            <li key={c.articulo_id} className="flex justify-between gap-2 py-1.5">
              <span className="truncate">
                {nombreCompleto({ ...c, nombre: c.articulo })} <span className="text-muted-foreground">{c.codigo}</span>
              </span>
              <span className="font-medium tabular-nums">
                {formatearCantidad(c.total, c.unidad)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Obras() {
  const [verCerradas, setVerCerradas] = useState(false)
  const obras = useObras({ soloAbiertas: !verCerradas })
  const clientes = useClientes()
  const guardar = useGuardar('obras')
  const [editando, setEditando] = useState<ObraConCliente | 'nuevo' | null>(null)
  const form = useForm<Valores>({ resolver: zodResolver(esquema) })

  function abrir(o: ObraConCliente | 'nuevo') {
    form.reset(
      o === 'nuevo'
        ? { codigo: '', nombre: '', cliente_id: null, direccion: '', estatus: 'abierta' }
        : {
            codigo: o.codigo,
            nombre: o.nombre,
            cliente_id: o.cliente_id,
            direccion: o.direccion ?? '',
            estatus: o.estatus as Valores['estatus'],
          },
    )
    setEditando(o)
  }

  const enviar = form.handleSubmit(async ({ codigo, ...v }) => {
    if (editando !== 'nuevo' && !codigo) {
      form.setError('codigo', { message: 'El código no puede quedar vacío' })
      return
    }
    try {
      await guardar.mutateAsync({
        id: editando === 'nuevo' ? undefined : editando?.id,
        valores: { ...v, direccion: v.direccion || null, ...(codigo && { codigo }) },
      })
      toast.success('Obra guardada')
      setEditando(null)
    } catch (err) {
      toast.error('No se pudo guardar', { description: mensajeError(err) })
    }
  })

  return (
    <>
      <PaginaCatalogo
        titulo="Obras"
        consulta={obras}
        vacio={verCerradas ? 'Aún no hay obras.' : 'No hay obras abiertas.'}
        onAgregar={() => abrir('nuevo')}
        textoAgregar="Nueva obra"
        claveFila={(o) => o.id}
        buscar={(o) => [o.codigo, o.nombre, o.cliente?.nombre, o.direccion]}
        placeholderBuscar="Buscar por código, obra o cliente…"
        extra={
          <Tabs
            value={verCerradas ? 'todas' : 'abiertas'}
            onValueChange={(v) => setVerCerradas(v === 'todas')}
            className="mb-4"
          >
            <TabsList>
              <TabsTrigger value="abiertas">Abiertas</TabsTrigger>
              <TabsTrigger value="todas">Todas</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        fila={(o) => (
          <FilaCatalogo
            onClick={() => abrir(o)}
            titulo={
              <>
                <span className="text-primary font-mono">{o.codigo}</span> · {o.nombre}
              </>
            }
            detalle={o.cliente?.nombre ?? 'Sin cliente'}
            inactivo={o.estatus === 'cerrada'}
            derecha={o.estatus === 'cerrada' && <Badge variant="outline">Cerrada</Badge>}
          />
        )}
      />
      <DialogoFormulario
        abierto={editando !== null}
        onCerrar={() => setEditando(null)}
        titulo={editando === 'nuevo' ? 'Nueva obra' : 'Editar obra'}
        descripcion={
          editando === 'nuevo' ? 'Si dejas el código vacío se genera solo (OB-0001…).' : undefined
        }
        onEnviar={enviar}
        guardando={guardar.isPending}
      >
        <div className="grid grid-cols-[8rem_1fr] gap-3">
          <Campo id="codigo" etiqueta="Código" error={form.formState.errors.codigo?.message}>
            <Input
              id="codigo"
              className="h-11 font-mono"
              placeholder="Auto"
              {...form.register('codigo')}
            />
          </Campo>
          <Campo id="nombre" etiqueta="Nombre" error={form.formState.errors.nombre?.message}>
            <Input id="nombre" className="h-11" {...form.register('nombre')} />
          </Campo>
        </div>
        <Campo id="cliente" etiqueta="Cliente" opcional>
          <Controller
            control={form.control}
            name="cliente_id"
            render={({ field }) => (
              <Selector
                id="cliente"
                opciones={(clientes.data ?? []).map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
                valor={field.value}
                onCambio={field.onChange}
                placeholder="Sin cliente"
                permitirQuitar
              />
            )}
          />
        </Campo>
        <Campo id="direccion" etiqueta="Dirección" opcional>
          <Input id="direccion" className="h-11" {...form.register('direccion')} />
        </Campo>
        <label className="flex items-center gap-2 text-sm">
          <Controller
            control={form.control}
            name="estatus"
            render={({ field }) => (
              <input
                type="checkbox"
                className="size-4"
                checked={field.value === 'cerrada'}
                onChange={(e) => field.onChange(e.target.checked ? 'cerrada' : 'abierta')}
              />
            )}
          />
          Obra cerrada (ya no aparece al registrar salidas)
        </label>
        {editando && editando !== 'nuevo' && <ConsumoObra obraId={editando.id} />}
      </DialogoFormulario>
    </>
  )
}
