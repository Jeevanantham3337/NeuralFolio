import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { adminSessions, adminUsers } from "@/server/db/schema";
import { LOGIN_PATH, SESSION_COOKIE, SESSION_TTL_MS } from "./constants";

export type AdminUser = { id: string; email: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a DB-backed session and sets the cookie. Only the SHA-256 of the token is stored. */
export async function createSession(userId: string, ip: string, userAgent: string | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date())); // housekeeping
  await db.insert(adminSessions).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
    ip,
    userAgent: userAgent?.slice(0, 400) ?? null,
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashToken(token)));
  // A __Host- cookie can only be overwritten by a Set-Cookie that also carries Secure, so
  // expire it with the same attributes instead of cookies().delete().
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** Current admin, or null. Memoised per request. Reads cookies, so call it inside <Suspense>. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 128) return null;
  const lookup = () =>
    db
      .select({ id: adminUsers.id, email: adminUsers.email })
      .from(adminSessions)
      .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.userId))
      .where(and(eq(adminSessions.tokenHash, hashToken(token)), gt(adminSessions.expiresAt, sql`now()`)))
      .limit(1);
  let rows: Awaited<ReturnType<typeof lookup>>;
  try {
    rows = await lookup();
  } catch (e) {
    // Pooled sockets can go stale while a serverless function is frozen. Log the real cause
    // (Drizzle hides it behind "Failed query") and retry once on a fresh connection.
    console.error("[getAdmin] session lookup failed, retrying:", e instanceof Error ? (e.cause ?? e) : e);
    rows = await lookup();
  }
  return rows[0] ?? null;
});

/**
 * The real authorization check. Call it first in every admin page, Server Action and
 * route handler. The proxy only does a cheap cookie-presence redirect for UX.
 */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect(LOGIN_PATH);
  return admin;
}
