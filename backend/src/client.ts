import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = ReturnType<typeof createDb>["db"];

/**
 * Creates a Postgres client. `prepare: false` is required for Supabase's
 * transaction pooler (port 6543), which does not support prepared statements.
 */
export function createDb(url = process.env.DATABASE_URL, opts: { max?: number } = {}) {
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, { prepare: false, max: opts.max ?? 5, ssl: "require" });
  return { db: drizzle(client, { schema }), client };
}

export { schema };
