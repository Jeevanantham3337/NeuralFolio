"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db, schema } from "@/server/db";
import { clientIp, rateLimit } from "@/server/auth/rate-limit";

export type ContactState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "subject" | "message", string>>;
};

// Control characters (except tab/newline) are stripped so stored text is safe to show anywhere.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");

const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100, "Name is too long.").transform(clean),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  subject: z.string().trim().min(1, "Please enter a subject.").max(150, "Subject is too long.").transform(clean),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(5000, "Message is too long (5000 max).")
    .transform(clean),
});

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: real users never see this field. Pretend success so bots learn nothing.
  if (String(formData.get("website") ?? "").length > 0) return { ok: true };

  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    subject: formData.get("subject") ?? "",
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: NonNullable<ContactState["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof typeof fieldErrors;
      if (k && !fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;

  const h = await headers();
  const ip = clientIp(h);
  const [byIp, byEmail, global] = await Promise.all([
    rateLimit(`contact:ip:${ip}`, 5, 60 * 60),
    rateLimit(`contact:email:${data.email}`, 3, 60 * 60),
    rateLimit("contact:global", 200, 24 * 60 * 60), // backstop against distributed floods
  ]);
  if (!byIp.allowed || !byEmail.allowed || !global.allowed) {
    const wait = Math.max(byIp.retryAfterSeconds, byEmail.retryAfterSeconds);
    return { error: `Too many messages. Please try again in ${Math.max(1, Math.ceil(wait / 60))} minute(s).` };
  }

  try {
    await db.insert(schema.contactMessages).values({
      ...data,
      ip,
      userAgent: (h.get("user-agent") ?? "").slice(0, 400) || null,
    });
  } catch (err) {
    console.error("contact insert failed", err);
    return { error: "Something went wrong. Please try again later." };
  }
  return { ok: true };
}
