import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { z } from "zod";
import { ARGON2_OPTS } from "../src/argon2";
import { createDb, schema } from "../src/client";

const input = z.object({
  ADMIN_EMAIL: z.string().email().max(254),
  ADMIN_PASSWORD: z.string().min(12, "ADMIN_PASSWORD must be at least 12 characters").max(200),
});

const parsed = input.safeParse(process.env);
if (!parsed.success) {
  console.error(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n"));
  process.exit(1);
}

const email = parsed.data.ADMIN_EMAIL.toLowerCase();
const passwordHash = await hash(parsed.data.ADMIN_PASSWORD, ARGON2_OPTS);

const { db, client } = createDb(undefined, { max: 1 });
try {
  // Upsert: re-running rotates the password for that admin.
  await db
    .insert(schema.adminUsers)
    .values({ email, passwordHash })
    .onConflictDoUpdate({ target: schema.adminUsers.email, set: { passwordHash } });
  console.log(`Admin ready: ${email}. Remove ADMIN_PASSWORD from .env now.`);
} finally {
  await client.end();
}
