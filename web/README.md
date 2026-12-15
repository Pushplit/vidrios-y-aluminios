# Inventario · Vidrios y Aluminios (web)

App web instalable (PWA) para registrar entradas, salidas y devoluciones de herrajes y herramientas.

**Stack:** Vite + React + TypeScript · Supabase · TanStack Query · Tailwind + shadcn/ui · React Router · react-hook-form + zod.

## Desarrollo local

```bash
# 1. En la raíz del repo: levantar Supabase local
supabase start

# 2. En web/: configurar variables (la llave sale de `supabase status`)
cp .env.example .env.local

# 3. Instalar y arrancar
npm install
npm run dev        # http://localhost:5173
```

Usuario de prueba (lo crea `supabase/seed.sql`): `admin@local.test` / `admin1234`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción en `dist/` |
| `npm run typecheck` | Revisa tipos de TypeScript |
| `npm run tipos` | Regenera `src/lib/database.types.ts` desde la base local. Córrelo después de cada cambio de esquema |

## Estructura

```
src/
  lib/         supabase, sesión (auth), consultas (TanStack Query), formato
  components/  layout, selector con buscador, filas y diálogos reutilizables
  components/ui/  componentes de shadcn/ui
  paginas/     Inicio, Registrar, Movimientos, Inventario, Login
  paginas/gestion/  Artículos, Trabajadores, Obras, Clientes
```

Los permisos los aplica la base de datos (RLS). Las restricciones de la interfaz, como ocultar pantallas de admin, son solo de comodidad.
