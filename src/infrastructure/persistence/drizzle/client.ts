import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const createDb = () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return drizzle(pool, { schema });
};

type Database = ReturnType<typeof createDb>;

const globalForDb = globalThis as unknown as {
  db?: Database;
};

export const db: Database = globalForDb.db ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.db = db;
}

export type Db = Database;
