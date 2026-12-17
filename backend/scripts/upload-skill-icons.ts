import "dotenv/config";
import { eq, isNull } from "drizzle-orm";
import { createDb, schema } from "../src/client";

/**
 * Uploads brand SVGs (from devicons.io) to the public Supabase Storage bucket and
 * stores the public URL in skills.icon_url. Skills that already have an icon are
 * skipped unless FORCE=1. Skills not listed below are reported as "no icon".
 */
const BASE = "https://devicons.io/devicons/icons";
const ICONS: Record<string, string> = {
  Python: "python.svg",
  TypeScript: "typescript-icon.svg",
  Java: "java.svg",
  PyTorch: "pytorch-icon.svg",
  FastAPI: "fastapi-icon.svg",
  "Node.js": "nodejs-icon.svg",
  PostgreSQL: "postgresql.svg",
  Supabase: "supabase-icon.svg",
  GCP: "google-cloud.svg",
  Docker: "docker-icon.svg",
  React: "react.svg",
  "Next.js": "nextjs-icon.svg",
  "Tailwind CSS": "tailwind-icon.svg",
  "Three.js": "threejs.svg",
  Git: "git-icon.svg",
};

const raw = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET || "portfolio-media";
if (!raw || !key) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  process.exit(1);
}
const origin = new URL(raw).origin;
const force = process.env.FORCE === "1";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const { db, client } = createDb(undefined, { max: 1 });
try {
  const rows = force
    ? await db.select().from(schema.skills)
    : await db.select().from(schema.skills).where(isNull(schema.skills.iconUrl));

  const missing: string[] = [];
  for (const s of rows) {
    const file = ICONS[s.name];
    if (!file) {
      missing.push(s.name);
      continue;
    }
    const res = await fetch(`${BASE}/${file}`);
    if (!res.ok) {
      console.error(`download failed: ${s.name} (${res.status})`);
      missing.push(s.name);
      continue;
    }
    const svg = Buffer.from(await res.arrayBuffer());
    const path = `skills/${slug(s.name)}.svg`;
    const up = await fetch(`${origin}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        apikey: key,
        "Content-Type": "image/svg+xml",
        "x-upsert": "true",
      },
      body: svg,
    });
    if (!up.ok) {
      console.error(`upload failed: ${s.name} (${up.status}) ${await up.text()}`);
      continue;
    }
    const url = `${origin}/storage/v1/object/public/${bucket}/${path}`;
    await db.update(schema.skills).set({ iconUrl: url }).where(eq(schema.skills.id, s.id));
    console.log(`ok: ${s.name}`);
  }
  console.log(`\nNo icon (add later via admin): ${missing.join(", ") || "none"}`);
} finally {
  await client.end();
}
