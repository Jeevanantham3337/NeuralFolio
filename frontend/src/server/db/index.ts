import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");

// Reuse one client across hot reloads in dev. `prepare: false` is required for Supabase's
// transaction pooler (port 6543) and harmless on direct connections.
const g = globalThis as unknown as { __portfolioPg?: postgres.Sql };
const client =
  g.__portfolioPg ?? postgres(url, { prepare: false, max: 5, ssl: "require", idle_timeout: 20 });
if (process.env.NODE_ENV !== "production") g.__portfolioPg = client;

export const db = drizzle(client, { schema });
export { schema };
