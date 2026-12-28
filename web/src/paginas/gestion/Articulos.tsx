import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Campo, DialogoFormulario, FilaCatalogo, PaginaCatalogo } from '@/components/Catalogo'
import { ImportarArticulos } from '@/components/ImportarArticulos'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useArticulos, useGuardar } from '@/lib/consultas'
import { mensajeError } from '@/lib/formato'
import { UNIDADES, type Articulo } from '@/lib/supabase'

const esquema = z.object({
  codigo: z.string().trim().min(1, 'Escribe un código'),
  nombre: z.string().trim().min(1, 'Escribe el nombre'),
  tipo: z.enum(['herraje', 'herramienta']),
  categoria: z.string().trim(),
  unidad: z.enum(UNIDADES),
  stock_minimo: z.number({ error: 'Escribe un número' }).min(0, 'No puede ser negativo'),
  activo: z.boolean(),
})
type Entrada = z.input<typeof esquema>
type Valores = z.output<typeof esquema>

const VACIO: Entrada = {
  codigo: '',
  nombre: '',
  tipo: 'herraje',
  categoria: '',
  unidad: 'pieza',
  stock_minimo: 0,
  activo: true,
}

export function Articulos() {
  const articulos = useArticulos()
  const guardar = useGuardar('articulos')
  const [editando, setEditando] = useState<Articulo | 'nuevo' | null>(null)
  const form = useForm<Entrada, unknown, Valores>({ resolver: zodResolver(esquema) })
  const errores = form.formState.errors

  function abrir(a: Articulo | 'nuevo') {
    form.reset(
      a === 'nuevo'
        ? VACIO
        : {
            codigo: a.codigo,
            nombre: a.nombre,
            tipo: a.tipo as Entrada['tipo'],
            categoria: a.categoria ?? '',
            unidad: a.unidad as Entrada['unidad'],
            stock_minimo: a.stock_minimo,
            activo: a.activo,
          },
    )
    setEditando(a)
  }

  const enviar = form.handleSubmit(async (v) => {
    try {
      await guardar.mutateAsync({
        id: editando === 'nuevo' ? undefined : editando?.id,
        valores: { ...v, categoria: v.categoria || null },
      })
      toast.success('Artículo guardado')
      setEditando(null)
    } catch (err) {
      toast.error('No se pudo guardar', { description: mensajeError(err) })
    }
  })

  return (
    <>
      <PaginaCatalogo
        titulo="Artículos"
        consulta={articulos}
        vacio="Aún no hay artículos."
        onAgregar={() => abrir('nuevo')}
        extra={<ImportarArticulos existentes={articulos.data ?? []} />}
        claveFila={(a) => a.id}
        fila={(a) => (
          <FilaCatalogo
            onClick={() => abrir(a)}
            titulo={a.nombre}
            detalle={`${a.codigo}${a.categoria ? ` · ${a.categoria}` : ''}`}
            inactivo={!a.activo}
            derecha={
              <div className="flex gap-1">
                <Badge variant="secondary">
                  {a.tipo === 'herraje' ? 'Herraje' : 'Herramienta'}
                </Badge>
                {!a.activo && <Badge variant="outline">Inactivo</Badge>}
              </div>
            }
          />
        )}
      />
      <DialogoFormulario
        abierto={editando !== null}
        onCerrar={() => setEditando(null)}
        titulo={editando === 'nuevo' ? 'Nuevo artículo' : 'Editar artículo'}
        descripcion="El stock no se edita aquí: se calcula con las entradas y salidas."
        onEnviar={enviar}
        guardando={guardar.isPending}
      >
        <div className="grid grid-cols-2 gap-3">
          <Campo id="codigo" etiqueta="Código" error={errores.codigo?.message}>
            <Input id="codigo" className="h-11" {...form.register('codigo')} />
          </Campo>
          <Campo id="tipo" etiqueta="Tipo">
            <Controller
              control={form.control}
              name="tipo"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="tipo" className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="herraje">Herraje</SelectItem>
                    <SelectItem value="herramienta">Herramienta</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </Campo>
        </div>
        <Campo id="nombre" etiqueta="Nombre" error={errores.nombre?.message}>
          <Input id="nombre" className="h-11" {...form.register('nombre')} />
        </Campo>
        <Campo id="categoria" etiqueta="Categoría" opcional>
          <Input
            id="categoria"
            className="h-11"
            placeholder="Ej. Bisagras"
            {...form.register('categoria')}
          />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="unidad" etiqueta="Unidad">
            <Controller
              control={form.control}
              name="unidad"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="unidad" className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIDADES.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Campo>
          <Campo
            id="stock_minimo"
            etiqueta="Stock mínimo"
            error={errores.stock_minimo?.message}
          >
            <Input
              id="stock_minimo"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="h-11"
              {...form.register('stock_minimo', { valueAsNumber: true })}
            />
          </Campo>
        </div>
        <p className="text-muted-foreground -mt-2 text-xs">
          Con stock mínimo 0 no se generan alertas por stock bajo.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...form.register('activo')} />
          Activo (aparece al registrar movimientos)
        </label>
      </DialogoFormulario>
    </>
  )
}
