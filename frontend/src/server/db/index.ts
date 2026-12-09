import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");

// Reuse one client across hot reloads in dev. `prepare: false` is required for Supabase's
// transaction pooler (port 6543) and harmless on direct connections / the session pooler.
//
// Session pooler (port 5432) has a small, fixed number of client slots shared by every
// serverless instance, so keep each instance's pool small and release idle connections fast.
// Not 1: some actions call `db` while a transaction already holds a connection.
const isProd = process.env.NODE_ENV === "production";
const g = globalThis as unknown as { __portfolioPg?: postgres.Sql };
const client =
  g.__portfolioPg ??
  postgres(url, {
    prepare: false,
    max: isProd ? 3 : 5,
    ssl: "require",
    idle_timeout: isProd ? 5 : 20,
    connect_timeout: 15,
  });
if (!isProd) g.__portfolioPg = client;

export const db = drizzle(client, { schema });
export { schema };
