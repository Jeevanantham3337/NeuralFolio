import "dotenv/config";
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set (see .env.example)");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./migrations",
  schemaFilter: ["portfolio"],
  dbCredentials: {
    // Use the DIRECT (non-pooled) connection for migrations when available.
    url: process.env.DATABASE_DIRECT_URL ?? process.env.DATABASE_URL,
  },
  strict: true,
  verbose: true,
});
