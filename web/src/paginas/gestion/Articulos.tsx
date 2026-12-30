import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Campo, DialogoFormulario, FilaCatalogo, PaginaCatalogo } from '@/components/Catalogo'
import { ImportarArticulos } from '@/components/ImportarArticulos'
import { SelectorTexto } from '@/components/SelectorTexto'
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
import { claveArticulo, limpiarTexto, mensajeError, nombreCompleto } from '@/lib/formato'
import { UNIDADES, type Articulo } from '@/lib/supabase'

// Se eligen de una lista con los valores que ya existen en el catálogo.
const LISTAS = [
  ['familia', 'Familia'],
  ['modelo', 'Modelo'],
  ['color', 'Color'],
] as const
// Opcionales: el mismo herraje puede darse de alta varias veces con distinta medida o marca.
const MEDIDAS = [
  ['medida1', 'Largo'],
  ['medida2', 'Ancho'],
  ['medida3', 'Calibre / grosor'],
] as const
const NUMEROS = [
  ['m2', 'm²'],
  ['costo_proveedor', 'Costo proveedor'],
  ['costo_unitario', 'Costo unitario'],
  ['precio_publico', 'Precio público'],
  ['mano_obra', 'Mano de obra'],
] as const

const texto = z.string().transform(limpiarTexto)
const numeroOpcional = z
  .number({ error: 'Escribe un número' })
  .min(0, 'No puede ser negativo')
  .nullable()
/** Input vacío → null (los campos numéricos opcionales). */
const vacioANull = (v: unknown) => (v === '' || v == null ? null : Number(v))

const esquema = z.object({
  codigo: z.string().trim().min(1, 'Escribe un código'),
  nombre: z.string().transform(limpiarTexto).pipe(z.string().min(1, 'Escribe el nombre')),
  tipo: z.enum(['herraje', 'herramienta']),
  categoria: z.string().trim(),
  unidad: z.enum(UNIDADES),
  stock_minimo: z.number({ error: 'Escribe un número' }).min(0, 'No puede ser negativo'),
  familia: texto,
  modelo: texto,
  color: texto,
  marca: texto,
  medida1: texto,
  medida2: texto,
  medida3: texto,
  m2: numeroOpcional,
  costo_proveedor: numeroOpcional,
  costo_unitario: numeroOpcional,
  precio_publico: numeroOpcional,
  mano_obra: numeroOpcional,
  mano_obra_detalle: texto,
  referencia: texto,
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
  familia: '',
  modelo: '',
  color: '',
  marca: '',
  medida1: '',
  medida2: '',
  medida3: '',
  m2: null,
  costo_proveedor: null,
  costo_unitario: null,
  precio_publico: null,
  mano_obra: null,
  mano_obra_detalle: '',
  referencia: '',
  activo: true,
}

export function Articulos() {
  const articulos = useArticulos()
  const guardar = useGuardar('articulos')
  const [editando, setEditando] = useState<Articulo | 'nuevo' | null>(null)
  const form = useForm<Entrada, unknown, Valores>({ resolver: zodResolver(esquema) })
  const errores = form.formState.errors
  const categoria = useWatch({ control: form.control, name: 'categoria' })

  /** Valores distintos de un campo en el catálogo, ordenados (sin repetir mayúsculas). */
  function opciones(
    campo: 'categoria' | 'marca' | (typeof LISTAS)[number][0],
    soloCategoria?: string,
  ) {
    const vistos = new Map<string, string>()
    for (const a of articulos.data ?? []) {
      if (soloCategoria && a.categoria !== soloCategoria) continue
      const v = a[campo]
      if (v && !vistos.has(v.toLowerCase())) vistos.set(v.toLowerCase(), v)
    }
    return [...vistos.values()].sort((x, y) => x.localeCompare(y, 'es'))
  }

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
            familia: a.familia ?? '',
            modelo: a.modelo ?? '',
            color: a.color ?? '',
            marca: a.marca ?? '',
            medida1: a.medida1 ?? '',
            medida2: a.medida2 ?? '',
            medida3: a.medida3 ?? '',
            m2: a.m2,
            costo_proveedor: a.costo_proveedor,
            costo_unitario: a.costo_unitario,
            precio_publico: a.precio_publico,
            mano_obra: a.mano_obra,
            mano_obra_detalle: a.mano_obra_detalle ?? '',
            referencia: a.referencia ?? '',
            activo: a.activo,
          },
    )
    setEditando(a)
  }

  const enviar = form.handleSubmit(async (v) => {
    const id = editando === 'nuevo' ? undefined : editando?.id
    const clave = claveArticulo(v)
    const repetido = articulos.data?.find((a) => a.id !== id && claveArticulo(a) === clave)
    if (repetido) {
      form.setError('nombre', {
        message: `Ya existe con el código ${repetido.codigo} (mismo nombre, medidas y marca). Cambia la medida o la marca si es otro.`,
      })
      return
    }
    try {
      await guardar.mutateAsync({
        id,
        // Textos vacíos se guardan como null.
        valores: Object.fromEntries(
          Object.entries(v).map(([k, x]) => [k, x === '' ? null : x]),
        ) as typeof v,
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
        buscar={(a) => [
          a.codigo,
          a.nombre,
          a.categoria,
          a.familia,
          a.modelo,
          a.color,
          a.marca,
          a.medida1,
          a.medida2,
          a.medida3,
        ]}
        placeholderBuscar="Buscar por código, nombre, medida, marca…"
        fila={(a) => (
          <FilaCatalogo
            onClick={() => abrir(a)}
            titulo={nombreCompleto(a)}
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
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            Medidas <span className="text-muted-foreground font-normal">(opcional)</span>
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {MEDIDAS.map(([k, etiqueta]) => (
              <Input
                key={k}
                id={k}
                className="h-11"
                placeholder={etiqueta}
                aria-label={etiqueta}
                {...form.register(k)}
              />
            ))}
          </div>
        </fieldset>
        <Campo id="marca" etiqueta="Marca" opcional>
          <Controller
            control={form.control}
            name="marca"
            render={({ field }) => (
              <SelectorTexto
                id="marca"
                opciones={opciones('marca')}
                valor={field.value}
                onCambio={field.onChange}
                placeholder="Elegir marca"
              />
            )}
          />
        </Campo>
        <Campo id="categoria" etiqueta="Categoría" opcional>
          <Controller
            control={form.control}
            name="categoria"
            render={({ field }) => (
              <SelectorTexto
                id="categoria"
                opciones={opciones('categoria')}
                valor={field.value}
                onCambio={field.onChange}
                placeholder="Elegir categoría"
              />
            )}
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
            opcional
            error={errores.stock_minimo?.message}
          >
            <Input
              id="stock_minimo"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="h-11"
              placeholder="0"
              {...form.register('stock_minimo', {
                setValueAs: (v) => (v === '' || v == null ? 0 : Number(v)),
              })}
            />
          </Campo>
        </div>
        <p className="text-muted-foreground -mt-2 text-xs">
          Con stock mínimo 0 no se generan alertas por stock bajo.
        </p>
        <details className="rounded-md border p-3 [&[open]>summary]:mb-3">
          <summary className="cursor-pointer text-sm font-medium">
            Más datos: familia, color, precios
          </summary>
          <div className="space-y-3">
            {LISTAS.map(([k, etiqueta]) => (
              <Campo key={k} id={k} etiqueta={etiqueta} opcional>
                <Controller
                  control={form.control}
                  name={k}
                  render={({ field }) => (
                    <SelectorTexto
                      id={k}
                      // La familia se filtra por la categoría elegida (si hay una).
                      opciones={opciones(k, k === 'familia' ? categoria : undefined)}
                      valor={field.value}
                      onCambio={field.onChange}
                      placeholder={`Elegir ${etiqueta.toLowerCase()}`}
                    />
                  )}
                />
              </Campo>
            ))}
            <div className="grid grid-cols-2 gap-3">
              {NUMEROS.map(([k, etiqueta]) => (
                <Campo key={k} id={k} etiqueta={etiqueta} opcional error={errores[k]?.message}>
                  <Input
                    id={k}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    className="h-11"
                    {...form.register(k, { setValueAs: vacioANull })}
                  />
                </Campo>
              ))}
            </div>
            <Campo id="mano_obra_detalle" etiqueta="Detalle de mano de obra" opcional>
              <Input
                id="mano_obra_detalle"
                className="h-11"
                placeholder="Ej. por bisagra"
                {...form.register('mano_obra_detalle')}
              />
            </Campo>
            <Campo id="referencia" etiqueta="Referencia (enlace o proveedor)" opcional>
              <Input id="referencia" className="h-11" {...form.register('referencia')} />
            </Campo>
          </div>
        </details>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...form.register('activo')} />
          Activo (aparece al registrar movimientos)
        </label>
      </DialogoFormulario>
    </>
  )
}
