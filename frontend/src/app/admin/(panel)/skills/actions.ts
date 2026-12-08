"use server";

import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { SKILL_ICON_KEYS } from "@/lib/admin-options";
import { db } from "@/server/db";
import { skillCategories, skills } from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { nextSortOrder, revalidatePublic } from "@/server/admin/mutate";
import {
  clean,
  fail,
  formToObject,
  isUniqueViolation,
  optUrl,
  reqStr,
  zodFail,
} from "@/server/admin/validation";

const categorySchema = z.object({
  id: z.uuid().optional(),
  name: reqStr(120, "Name"),
});

export async function saveCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;

  try {
    if (d.id) {
      const r = await db
        .update(skillCategories)
        .set({ name: d.name })
        .where(eq(skillCategories.id, d.id))
        .returning({ id: skillCategories.id });
      if (!r[0]) return { error: "This category no longer exists." };
    } else {
      await db
        .insert(skillCategories)
        .values({ name: d.name, sortOrder: await nextSortOrder("skill_categories") });
    }
  } catch (e) {
    if (isUniqueViolation(e)) return fail({ name: "A category with this name already exists" });
    throw e;
  }
  revalidatePublic();
  return { ok: true, message: d.id ? "Saved" : "Category added" };
}

const skillSchema = z.object({
  id: z.uuid().optional(),
  categoryId: z.uuid(),
  name: reqStr(80, "Name"),
  iconKey: z
    .string()
    .optional()
    .transform((v) => clean(v ?? ""))
    .refine((v) => v === "" || (SKILL_ICON_KEYS as readonly string[]).includes(v), "Unknown icon")
    .transform((v) => (v === "" ? null : v)),
  iconUrl: optUrl,
});

export async function saveSkill(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = skillSchema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;

  try {
    if (d.id) {
      const r = await db
        .update(skills)
        .set({ name: d.name, iconKey: d.iconKey, iconUrl: d.iconUrl })
        .where(eq(skills.id, d.id))
        .returning({ id: skills.id });
      if (!r[0]) return { error: "This skill no longer exists." };
    } else {
      await db.insert(skills).values({
        categoryId: d.categoryId,
        name: d.name,
        iconKey: d.iconKey,
        iconUrl: d.iconUrl,
        sortOrder: await nextSortOrder("skills", sql`where category_id = ${d.categoryId}`),
      });
    }
  } catch (e) {
    if (isUniqueViolation(e)) return fail({ name: "This skill already exists in the category" });
    throw e;
  }
  revalidatePublic();
  return { ok: true, message: d.id ? "Saved" : "Skill added" };
}
