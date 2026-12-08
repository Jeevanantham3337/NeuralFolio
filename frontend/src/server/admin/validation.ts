import "server-only";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Strips control characters (keeps newlines) and trims. */
export const clean = (s: string) => s.replace(CONTROL_CHARS, "").trim();

/** Only http(s) URLs are accepted: blocks javascript:, data:, etc. */
export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function isIsoDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");

/* ---------------- zod building blocks (FormData -> typed values) ---------------- */

export const reqStr = (max: number, label: string) =>
  z
    .string(`${label} is required`)
    .transform(clean)
    .pipe(z.string().min(1, `${label} is required`).max(max, `Max ${max} characters`));

/** Optional text -> string | null */
export const optStr = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => clean(v ?? ""))
    .pipe(z.string().max(max, `Max ${max} characters`))
    .transform((v) => (v === "" ? null : v));

/** Optional text -> string ("" when empty) */
export const bodyStr = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => clean(v ?? ""))
    .pipe(z.string().max(max, `Max ${max} characters`));

export const optUrl = z
  .string()
  .optional()
  .transform((v) => clean(v ?? ""))
  .pipe(z.string().max(2048, "URL is too long"))
  .refine((v) => v === "" || isHttpUrl(v), "Must be a valid http(s) URL")
  .transform((v) => (v === "" ? null : v));

export const reqEmail = z
  .string("Email is required")
  .transform(clean)
  .pipe(z.email("Enter a valid email").max(254));

export const reqDate = (label: string) =>
  z
    .string(`${label} is required`)
    .transform(clean)
    .pipe(z.string().refine(isIsoDate, "Use a valid date"));

export const optDate = z
  .string()
  .optional()
  .transform((v) => clean(v ?? ""))
  .pipe(z.string().refine((v) => v === "" || isIsoDate(v), "Use a valid date"))
  .transform((v) => (v === "" ? null : v));

export const optYear = z
  .string()
  .optional()
  .transform((v) => clean(v ?? ""))
  .pipe(z.string().regex(/^(\d{4})?$/, "Use a 4-digit year"))
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || (v >= 1950 && v <= 2100), "Year is out of range");

export const optInt = z
  .string()
  .optional()
  .transform((v) => clean(v ?? ""))
  .pipe(z.string().regex(/^(-?\d{1,6})?$/, "Use a whole number"))
  .transform((v) => (v === "" ? null : Number(v)));

export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

const dedupeCI = (items: string[]) => {
  const seen = new Set<string>();
  return items.filter((i) => {
    const k = i.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/** Repeated form field -> cleaned, non-empty (optionally de-duplicated) string[] */
export const listOf = (itemMax: number, maxItems = 50, unique = false) =>
  z
    .array(z.string())
    .optional()
    .transform((a) => (a ?? []).map(clean).filter(Boolean))
    .pipe(
      z
        .array(z.string().max(itemMax, `Each item can be at most ${itemMax} characters`))
        .max(maxItems, `At most ${maxItems} items`),
    )
    .transform((a) => (unique ? dedupeCI(a) : a));

/** FormData -> plain object. Keys in `listKeys` are always string[]. */
export function formToObject(fd: FormData, listKeys: readonly string[] = []) {
  const out: Record<string, string | string[]> = {};
  for (const key of new Set(Array.from(fd.keys()))) {
    if (key.startsWith("$ACTION")) continue;
    const vals = fd.getAll(key).filter((v): v is string => typeof v === "string");
    out[key] = listKeys.includes(key) ? vals : (vals[0] ?? "");
  }
  for (const k of listKeys) out[k] ??= [];
  return out;
}

export function zodFail(err: z.ZodError): ActionState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  return { error: "Please fix the highlighted fields.", fieldErrors };
}

export const fail = (
  fieldErrors: Record<string, string>,
  error = "Please fix the highlighted fields.",
): ActionState => ({ error, fieldErrors });

export function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } } | null;
  return err?.code === "23505" || err?.cause?.code === "23505";
}
