"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { db } from "@/server/db";
import { projectImages, projects, projectTechnologies } from "@/server/db/schema";
import { requireAdmin } from "@/server/auth/session";
import { nextSortOrder, revalidatePublic } from "@/server/admin/mutate";
import {
  SLUG_RE,
  bodyStr,
  checkbox,
  clean,
  fail,
  formToObject,
  isHttpUrl,
  isUniqueViolation,
  listOf,
  optDate,
  optInt,
  optStr,
  optUrl,
  reqStr,
  slugify,
  zodFail,
} from "@/server/admin/validation";

const LISTS = ["technologies", "imageUrl", "imageAlt"] as const;

const schema = z.object({
  id: z.uuid().optional(),
  intent: z.enum(["draft", "publish"]),
  title: reqStr(160, "Title"),
  slug: z
    .string()
    .optional()
    .transform((v) => clean(v ?? "").toLowerCase()),
  shortDescription: bodyStr(600),
  detailedDescription: bodyStr(20000),
  problemStatement: bodyStr(5000),
  solution: bodyStr(5000),
  technicalImplementation: bodyStr(10000),
  technologies: listOf(80, 40, true),
  imageUrl: z.array(z.string()),
  imageAlt: z.array(z.string()),
  thumbnailUrl: optUrl,
  githubUrl: optUrl,
  liveUrl: optUrl,
  category: optStr(80),
  isFeatured: checkbox,
  startDate: optDate,
  completionDate: optDate,
  sortOrder: optInt,
});

class NotFoundError extends Error {}

export async function saveProject(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();

  const parsed = schema.safeParse(formToObject(fd, LISTS));
  if (!parsed.success) return zodFail(parsed.error);
  const d = parsed.data;

  const slug = d.slug || slugify(d.title);
  if (!slug || !SLUG_RE.test(slug)) return fail({ slug: "Use lowercase letters, numbers and single hyphens" });
  if (d.startDate && d.completionDate && d.completionDate < d.startDate) {
    return fail({ completionDate: "Completion date can't be before the start date" });
  }

  const images = d.imageUrl
    .map((url, i) => ({ url: clean(url), altText: clean(d.imageAlt[i] ?? "").slice(0, 200) }))
    .filter((img) => img.url);
  if (images.length > 30) return fail({ images: "At most 30 images" });
  if (images.some((img) => img.url.length > 2048 || !isHttpUrl(img.url))) {
    return fail({ images: "Every image needs a valid http(s) URL" });
  }

  const status = d.intent === "publish" ? ("published" as const) : ("draft" as const);
  const values = {
    slug,
    title: d.title,
    shortDescription: d.shortDescription,
    detailedDescription: d.detailedDescription,
    problemStatement: d.problemStatement,
    solution: d.solution,
    technicalImplementation: d.technicalImplementation,
    thumbnailUrl: d.thumbnailUrl,
    githubUrl: d.githubUrl,
    liveUrl: d.liveUrl,
    category: d.category,
    isFeatured: d.isFeatured,
    startDate: d.startDate,
    completionDate: d.completionDate,
    status,
  };

  try {
    await db.transaction(async (tx) => {
      let projectId = d.id;
      if (projectId) {
        const updated = await tx
          .update(projects)
          .set({
            ...values,
            ...(d.sortOrder !== null ? { sortOrder: d.sortOrder } : {}),
            ...(status === "published" ? { publishedAt: sql`coalesce(${projects.publishedAt}, now())` } : {}),
          })
          .where(eq(projects.id, projectId))
          .returning({ id: projects.id });
        if (!updated[0]) throw new NotFoundError();
      } else {
        const [row] = await tx
          .insert(projects)
          .values({
            ...values,
            sortOrder: d.sortOrder ?? (await nextSortOrder("projects")),
            publishedAt: status === "published" ? sql`now()` : null,
          })
          .returning({ id: projects.id });
        if (!row) throw new Error("Insert failed");
        projectId = row.id;
      }

      // Child rows are replaced wholesale, in the order submitted.
      await tx.delete(projectTechnologies).where(eq(projectTechnologies.projectId, projectId));
      if (d.technologies.length) {
        await tx
          .insert(projectTechnologies)
          .values(d.technologies.map((name, i) => ({ projectId, name, sortOrder: i })));
      }
      await tx.delete(projectImages).where(eq(projectImages.projectId, projectId));
      if (images.length) {
        await tx.insert(projectImages).values(images.map((img, i) => ({ projectId, ...img, sortOrder: i })));
      }
    });
  } catch (e) {
    if (e instanceof NotFoundError) return { error: "This project no longer exists." };
    if (isUniqueViolation(e)) return fail({ slug: "This slug is already used by another project" });
    throw e;
  }

  revalidatePublic();
  if (!d.id) redirect("/admin/projects");
  return { ok: true, message: status === "published" ? "Saved and published." : "Saved as draft." };
}
