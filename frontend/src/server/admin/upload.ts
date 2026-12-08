"use server";

import { randomUUID } from "node:crypto";
import { db, schema } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

const IMAGE_MAX = 5 * 1024 * 1024;
const PDF_MAX = 5 * 1024 * 1024; // matches the bucket's 5 MB limit

/** MIME -> extension. The extension is derived here, never from the client filename. */
const TYPES: Record<string, { ext: string; max: number; magic: (b: Uint8Array) => boolean }> = {
  "image/png": { ext: "png", max: IMAGE_MAX, magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/jpeg": { ext: "jpg", max: IMAGE_MAX, magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/webp": {
    ext: "webp",
    max: IMAGE_MAX,
    magic: (b) => b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
  "image/gif": { ext: "gif", max: IMAGE_MAX, magic: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 },
  "application/pdf": { ext: "pdf", max: PDF_MAX, magic: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
};

function config() {
  const raw = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "portfolio-media";
  if (!raw || !key) return null;
  try {
    return { origin: new URL(raw).origin, key, bucket }; // strips any /rest/v1/ suffix
  } catch {
    return null;
  }
}

/**
 * Admin-only upload to a public Supabase Storage bucket. Returns the public URL.
 * Form fields: `file` (File), `kind` ("image" | "document", optional).
 */
export async function uploadMedia(formData: FormData): Promise<UploadResult> {
  const admin = await requireAdmin();

  const cfg = config();
  if (!cfg) return { ok: false, error: "Storage is not configured. Enter a URL instead." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a file to upload." };

  const spec = TYPES[file.type];
  if (!spec) return { ok: false, error: "Unsupported type. Use PNG, JPEG, WebP, GIF or PDF." };
  if (file.size > spec.max) {
    return { ok: false, error: `File too large (max ${spec.max / 1024 / 1024} MB).` };
  }
  if (formData.get("kind") === "image" && file.type === "application/pdf") {
    return { ok: false, error: "This field needs an image, not a PDF." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!spec.magic(bytes)) return { ok: false, error: "File contents do not match its type." };

  const now = new Date();
  const folder = file.type === "application/pdf" ? "docs" : "images";
  const storagePath = `${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${spec.ext}`;

  const res = await fetch(`${cfg.origin}/storage/v1/object/${cfg.bucket}/${storagePath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.key}`,
      apikey: cfg.key,
      "Content-Type": file.type,
      "x-upsert": "false",
      "Cache-Control": "max-age=31536000",
    },
    body: bytes,
  });
  if (!res.ok) {
    console.error("storage upload failed", res.status);
    return { ok: false, error: "Upload failed. Check the bucket name and key." };
  }

  const url = `${cfg.origin}/storage/v1/object/public/${cfg.bucket}/${storagePath}`;
  await db.insert(schema.media).values({
    url,
    storagePath,
    mimeType: file.type,
    sizeBytes: file.size,
    originalName: file.name.slice(0, 255),
    uploadedBy: admin.id,
  });
  return { ok: true, url };
}
