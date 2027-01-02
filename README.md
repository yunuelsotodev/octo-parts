# Octo Parts

Punto de venta y panel administrativo para refacciones. Next.js App Router con
arquitectura por slices (vertical slice architecture), oRPC + TanStack Query para
el transporte de datos, Drizzle ORM sobre PostgreSQL, Zustand para estado de UI y
Effect para los casos de uso con orquestacion/retry.

## Stack

| Capa | Herramienta |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4, shadcn/ui (Base UI) + lucide-react |
| Transporte | oRPC v1 (`contract` + `handler`) |
| Datos cliente | TanStack Query v5 (prefetch + hydrate en Server Components) |
| Estado UI | Zustand (persistido donde aplica) |
| Dominio/aplicacion | TypeScript puro + Zod + Effect |
| Persistencia | Drizzle ORM + `pg` |
| Auth | Better Auth (Drizzle adapter, plugin admin, Google/Facebook) |
| Storage | Cloudflare R2 con `aws4fetch` |
| Scraping | Playwright (Amazon) |

## Estructura

```
src/
├── app/                          # Solo rutas, layouts y route handlers
│   ├── (auth)/login/
│   ├── (public)/
│   ├── admin/                    # products, shell, statements
│   ├── api/auth/[...all]/        # Better Auth
│   └── rpc/[[...rest]]/          # RPCHandler de oRPC
├── features/                     # Vertical slices
│   ├── admin/                    # Menu/shell
│   ├── auth/                     # Login, OAuth
│   ├── cart/                     # Carrito y su store de UI
│   ├── catalog/                  # Marcas y modelos
│   ├── products/                 # Catalogo y CRUD de productos
│   └── scraper/                  # Amazon + cache de precios
│       ├── domain/
│       ├── application/
│       ├── infrastructure/
│       ├── transport/
│       └── ui/
├── infrastructure/
│   ├── auth/                     # Better Auth + sesion
│   ├── persistence/drizzle/      # schema, client, UoW, seed
│   └── storage/                  # R2
├── lib/
│   ├── orpc/                     # contract, router, clients, serializer
│   └── query/                    # QueryClient + prefetch/hydrate
└── shared/                       # UI base, lib y tipos compartidos
```

Reglas de dependencia:

- `domain` no importa `infrastructure` ni `app`.
- `application` solo importa `domain` y `shared`.
- `transport` (oRPC) es delgado: valida, autoriza y delega.
- `infrastructure` implementa los puertos con factories (`make...`).
- La UI nunca consulta la base de datos: usa `orpc.*` + TanStack Query.

## Flujo de datos

1. El Server Component hace `prefetch(orpcServer.<proc>.queryOptions(...))`.
2. `<HydrateClient>` hidrata el `QueryClient`.
3. El Client Component usa `useSuspenseQuery` / `useMutation` con el mismo
   `orpc.*` (mismas query keys).
4. Las mutaciones invalidan el cache y refrescan el RSC.

## Scripts

```bash
pnpm dev          # desarrollo
pnpm build        # build de produccion
pnpm start        # servidor de produccion
pnpm lint         # ESLint
pnpm typecheck    # TypeScript

pnpm db:generate  # genera migracion SQL desde el schema Drizzle
pnpm db:migrate   # aplica migraciones (base nueva)
pnpm db:push      # sincroniza schema sin historial (util para BD existente)
pnpm db:studio    # Drizzle Studio
pnpm db:seed      # seed de usuario admin + marcas/modelos
```

## Base de datos

El esquema vive en
`src/infrastructure/persistence/drizzle/schema.ts` y la migracion base en
`drizzle/0000_*.sql`.

- **Base nueva:** `docker compose up -d` y luego `pnpm db:migrate`.
- **Base existente creada con Prisma:** las tablas ya existen. Usa
  `pnpm db:push` para reconciliar defaults/indices, o marca la migracion base
  como aplicada en `drizzle.__drizzle_migrations` (hash de
  `drizzle/meta/_journal.json`) y luego usa `pnpm db:migrate`.
- En este entorno local la linea base ya quedo marcada como aplicada y
  `_prisma_migrations` fue eliminada.
- El seed crea `brian.yunuel.soto.sanchez@gmail.com` con rol `admin` y carga
  marcas/modelos.

## Variables de entorno

Copia `.env.example` a `.env` y completa:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`
- `R2_*` (endpoint, credenciales, bucket, URL publica)

El scraper de precios requiere los navegadores de Playwright:

```bash
pnpm exec playwright install chromium
```

## Notas de rendimiento

- `react-icons` fue eliminado; todos los iconos usan `lucide-react`.
- Prisma y sus engines fueron reemplazados por Drizzle (mucho mas liviano).
- El SDK de AWS para S3 fue reemplazado por `aws4fetch`.
- `animejs` fue reemplazado por transiciones CSS.
- `node_modules` y `.next` no se versionan. El proyecto incluye skills de agentes
  en `agent/`, `.agents/` y `.claude/` (~63 MB); se pueden eliminar si no se usan
  en este repo.
