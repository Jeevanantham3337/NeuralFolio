"use server";

import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { db } from "@/server/db";
import { profile } from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { revalidatePublic } from "@/server/admin/mutate";
import { bodyStr, formToObject, listOf, optUrl, reqEmail, reqStr, zodFail } from "@/server/admin/validation";

const schema = z.object({
  fullName: reqStr(120, "Full name"),
  title: reqStr(160, "Title"),
  description: bodyStr(2000),
  heroHeadline: reqStr(200, "Hero headline"),
  heroSubtitle: bodyStr(400),
  profileImageUrl: optUrl,
  resumeUrl: optUrl,
  email: reqEmail,
  linkedinUrl: optUrl,
  githubUrl: optUrl,
  aboutIntro: bodyStr(2000),
  aboutBio: bodyStr(8000),
  interests: listOf(60, 30, true),
});

export async function saveProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = schema.safeParse(formToObject(fd, ["interests"]));
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  await db
    .insert(profile)
    .values({ id: 1, ...v })
    .onConflictDoUpdate({ target: profile.id, set: { ...v, updatedAt: new Date() } });
  revalidatePublic();
  return { ok: true, message: "Profile saved." };
}
