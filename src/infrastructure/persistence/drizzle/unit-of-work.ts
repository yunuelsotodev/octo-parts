import type { Db } from "@/infrastructure/persistence/drizzle/client";
import type { UnitOfWork } from "@/shared/ports/unit-of-work.port";

export const makeDrizzleUnitOfWork = (db: Db): UnitOfWork =>
  Object.freeze({
    execute: <T>(fn: (tx: unknown) => Promise<T>): Promise<T> =>
      db.transaction((tx) => fn(tx)),
  });
