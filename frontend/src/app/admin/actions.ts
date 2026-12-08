"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";
import { db } from "@/server/db";
import { adminUsers } from "@/server/db/schema";
import { clientIp, rateLimit } from "@/server/auth/rate-limit";
import { createSession, destroySession, getAdmin } from "@/server/auth/session";

// Argon2id, OWASP-recommended parameters (must match backend/src/argon2.ts).
const ARGON2 = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

// Verified when the email is unknown so response time doesn't reveal which emails exist.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hash("not-a-real-password", ARGON2));

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

export type LoginState = { error?: string };

const GENERIC = "Invalid email or password.";

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const h = await headers();
  const ip = clientIp(h);

  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: GENERIC };
  const { email, password } = parsed.data;

  // Per-IP and per-account limits (the account limit blocks distributed guessing).
  const [byIp, byEmail] = await Promise.all([
    rateLimit(`login:ip:${ip}`, 10, 15 * 60),
    rateLimit(`login:email:${email}`, 5, 15 * 60),
  ]);
  if (!byIp.allowed || !byEmail.allowed) {
    const wait = Math.max(byIp.retryAfterSeconds, byEmail.retryAfterSeconds);
    return { error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} minute(s).` };
  }

  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
  const valid = await verify(user?.passwordHash ?? (await getDummyHash()), password).catch(() => false);
  if (!user || !valid) return { error: GENERIC };

  await createSession(user.id, ip, h.get("user-agent"));
  await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, user.id));
  redirect("/admin");
}

export async function logoutAction() {
  // Only act for a real session; destroySession is a no-op otherwise.
  if (await getAdmin()) await destroySession();
  redirect("/admin/login");
}
