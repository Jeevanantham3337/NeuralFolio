"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { db } from "@/server/db";
import {
  experienceAchievements,
  experienceResponsibilities,
  experiences,
  experienceTechnologies,
} from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { nextSortOrder, revalidatePublic } from "@/server/admin/mutate";
import {
  bodyStr,
  checkbox,
  fail,
  formToObject,
  listOf,
  optDate,
  optInt,
  optStr,
  optUrl,
  reqDate,
  reqStr,
  zodFail,
} from "@/server/admin/validation";

const LISTS = ["responsibilities", "achievements", "technologies"] as const;

const schema = z.object({
  id: z.uuid().optional(),
  intent: z.enum(["draft", "publish"]),
  company: reqStr(160, "Company name"),
  jobTitle: reqStr(160, "Job title"),
  employmentType: z.enum(["full_time", "part_time", "contract", "internship", "freelance"], "Choose an employment type"),
  location: optStr(160),
  startDate: reqDate("Start date"),
  endDate: optDate,
  isCurrent: checkbox,
  logoUrl: optUrl,
  shortDescription: bodyStr(1000),
  responsibilities: listOf(500, 30),
  achievements: listOf(500, 30),
  technologies: listOf(80, 40, true),
  sortOrder: optInt,
});

class NotFoundError extends Error {}

export async function saveExperience(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();

  const parsed = schema.safeParse(formToObject(fd, LISTS));
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;

  if (!d.isCurrent) {
    if (!d.endDate) return fail({ endDate: "Add an end date, or tick “Currently working here”" });
    if (d.endDate < d.startDate) return fail({ endDate: "End date can't be before the start date" });
  }
  const endDate = d.isCurrent ? null : d.endDate;
  const status = d.intent === "publish" ? ("published" as const) : ("draft" as const);

  const values = {
    company: d.company,
    jobTitle: d.jobTitle,
    employmentType: d.employmentType,
    location: d.location,
    startDate: d.startDate,
    endDate,
    isCurrent: d.isCurrent,
    logoUrl: d.logoUrl,
    shortDescription: d.shortDescription,
    status,
  };

  try {
    await db.transaction(async (tx) => {
      let expId = d.id;
      if (expId) {
        const updated = await tx
          .update(experiences)
          .set({ ...values, ...(d.sortOrder !== null ? { sortOrder: d.sortOrder } : {}) })
          .where(eq(experiences.id, expId))
          .returning({ id: experiences.id });
        if (!updated[0]) throw new NotFoundError();
      } else {
        const [row] = await tx
          .insert(experiences)
          .values({ ...values, sortOrder: d.sortOrder ?? (await nextSortOrder("experiences")) })
          .returning({ id: experiences.id });
        if (!row) throw new Error("Insert failed");
        expId = row.id;
      }

      // Independent statements on the same transaction connection: postgres.js pipelines them,
      // so this is 2 network round trips instead of 6 (matters when the DB is far from the function).
      await Promise.all([
        tx.delete(experienceResponsibilities).where(eq(experienceResponsibilities.experienceId, expId)),
        tx.delete(experienceAchievements).where(eq(experienceAchievements.experienceId, expId)),
        tx.delete(experienceTechnologies).where(eq(experienceTechnologies.experienceId, expId)),
      ]);
      const inserts = [];
      if (d.responsibilities.length) {
        inserts.push(
          tx
            .insert(experienceResponsibilities)
            .values(d.responsibilities.map((text, i) => ({ experienceId: expId, text, sortOrder: i }))),
        );
      }
      if (d.achievements.length) {
        inserts.push(
          tx
            .insert(experienceAchievements)
            .values(d.achievements.map((text, i) => ({ experienceId: expId, text, sortOrder: i }))),
        );
      }
      if (d.technologies.length) {
        inserts.push(
          tx
            .insert(experienceTechnologies)
            .values(d.technologies.map((name, i) => ({ experienceId: expId, name, sortOrder: i }))),
        );
      }
      await Promise.all(inserts);
    });
  } catch (e) {
    if (e instanceof NotFoundError) return { error: "This experience no longer exists." };
    // Surface the real cause in Vercel runtime logs and keep the form (and typed input) alive.
    console.error("[saveExperience] failed:", e instanceof Error ? (e.cause ?? e) : e);
    return { error: "Couldn't save right now. Please try again in a moment." };
  }

  revalidatePublic();
  if (!d.id) redirect("/admin/experience");
  return { ok: true, message: status === "published" ? "Saved and published." : "Saved as draft." };
}
