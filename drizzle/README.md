# Migraciones Drizzle

- `0000_*.sql` es la linea base completa del esquema (11 tablas).
- Base nueva: `pnpm db:migrate` (verificado en una base limpia).
- Base existente creada con Prisma:
  - Opcion A: `pnpm db:push` para reconciliar el esquema sin recrear tablas.
  - Opcion B (historial de migraciones): marca la linea base como aplicada en
    `drizzle.__drizzle_migrations` con el hash de
    `drizzle/meta/_journal.json` y ejecuta `pnpm db:migrate`.
- Para cambios futuros: edita `src/infrastructure/persistence/drizzle/schema.ts`
  y ejecuta `pnpm db:generate`.
