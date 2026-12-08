"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { db } from "@/server/db";
import { education } from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { nextSortOrder, revalidatePublic } from "@/server/admin/mutate";
import { bodyStr, fail, formToObject, optInt, optStr, optYear, reqStr, zodFail } from "@/server/admin/validation";

const schema = z.object({
  id: z.uuid().optional(),
  intent: z.enum(["draft", "publish"]),
  institution: reqStr(200, "Institution"),
  degree: reqStr(160, "Degree"),
  specialization: optStr(160),
  score: optStr(60),
  startYear: optYear,
  endYear: optYear,
  description: bodyStr(3000),
  sortOrder: optInt,
});

export async function saveEducation(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = schema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;
  if (d.startYear !== null && d.endYear !== null && d.endYear < d.startYear) {
    return fail({ endYear: "End year can't be before the start year" });
  }
  const status = d.intent === "publish" ? ("published" as const) : ("draft" as const);
  const values = {
    institution: d.institution,
    degree: d.degree,
    specialization: d.specialization,
    score: d.score,
    startYear: d.startYear,
    endYear: d.endYear,
    description: d.description,
    status,
  };
  if (d.id) {
    const r = await db
      .update(education)
      .set({ ...values, ...(d.sortOrder !== null ? { sortOrder: d.sortOrder } : {}) })
      .where(eq(education.id, d.id))
      .returning({ id: education.id });
    if (!r.length) return { error: "This entry no longer exists." };
  } else {
    await db
      .insert(education)
      .values({ ...values, sortOrder: d.sortOrder ?? (await nextSortOrder("education")) });
  }
  revalidatePublic();
  if (!d.id) redirect("/admin/education");
  return { ok: true, message: status === "published" ? "Saved and published." : "Saved as draft." };
}
