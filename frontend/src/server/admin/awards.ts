import "server-only";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { db } from "@/server/db";
import { achievements, certifications } from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { nextSortOrder, revalidatePublic } from "@/server/admin/mutate";
import { bodyStr, formToObject, optDate, optInt, optStr, optUrl, reqStr, zodFail } from "@/server/admin/validation";

export type AwardKind = "achievements" | "certifications";

const schema = z.object({
  id: z.uuid().optional(),
  intent: z.enum(["draft", "publish"]),
  title: reqStr(200, "Title"),
  organization: optStr(200),
  date: optDate,
  description: bodyStr(3000),
  fileUrl: optUrl,
  credentialUrl: optUrl,
  sortOrder: optInt,
});

/** Achievements and certifications share one shape; only the table and date column differ. */
export async function saveAward(kind: AwardKind, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = schema.safeParse(formToObject(fd));
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;
  const status = d.intent === "publish" ? ("published" as const) : ("draft" as const);
  const common = {
    title: d.title,
    organization: d.organization,
    description: d.description,
    fileUrl: d.fileUrl,
    credentialUrl: d.credentialUrl,
    status,
  };
  const order = d.sortOrder !== null ? { sortOrder: d.sortOrder } : {};

  let found = true;
  if (kind === "achievements") {
    if (d.id) {
      const r = await db
        .update(achievements)
        .set({ ...common, awardedOn: d.date, ...order })
        .where(eq(achievements.id, d.id))
        .returning({ id: achievements.id });
      found = r.length > 0;
    } else {
      await db
        .insert(achievements)
        .values({ ...common, awardedOn: d.date, sortOrder: d.sortOrder ?? (await nextSortOrder("achievements")) });
    }
  } else if (d.id) {
    const r = await db
      .update(certifications)
      .set({ ...common, issuedOn: d.date, ...order })
      .where(eq(certifications.id, d.id))
      .returning({ id: certifications.id });
    found = r.length > 0;
  } else {
    await db
      .insert(certifications)
      .values({ ...common, issuedOn: d.date, sortOrder: d.sortOrder ?? (await nextSortOrder("certifications")) });
  }
  if (!found) return { error: "This item no longer exists." };

  revalidatePublic();
  if (!d.id) redirect(`/admin/${kind}`);
  return { ok: true, message: status === "published" ? "Saved and published." : "Saved as draft." };
}
