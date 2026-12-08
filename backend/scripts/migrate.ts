import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL (or DATABASE_DIRECT_URL) is not set");

const client = postgres(url, { max: 1, prepare: false, ssl: "require" });

try {
  await migrate(drizzle(client), { migrationsFolder: "./migrations" });
  console.log("Migrations applied.");
} finally {
  await client.end();
}
