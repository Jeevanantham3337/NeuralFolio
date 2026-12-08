import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import {
  experienceAchievements,
  experienceResponsibilities,
  experiences,
  experienceTechnologies,
} from "@/server/db/schema";
import { PageHeader, StatusBadge } from "@/components/admin/ui";
import { ExperienceForm, type ExperienceFormData } from "../ExperienceForm";

export default async function EditExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [x] = await db.select().from(experiences).where(eq(experiences.id, id)).limit(1);
  if (!x) notFound();
  const [resp, ach, tech] = await Promise.all([
    db.select().from(experienceResponsibilities).where(eq(experienceResponsibilities.experienceId, id)).orderBy(asc(experienceResponsibilities.sortOrder)),
    db.select().from(experienceAchievements).where(eq(experienceAchievements.experienceId, id)).orderBy(asc(experienceAchievements.sortOrder)),
    db.select().from(experienceTechnologies).where(eq(experienceTechnologies.experienceId, id)).orderBy(asc(experienceTechnologies.sortOrder)),
  ]);

  const initial: ExperienceFormData = {
    id: x.id,
    status: x.status,
    company: x.company,
    jobTitle: x.jobTitle,
    employmentType: x.employmentType,
    location: x.location ?? "",
    startDate: x.startDate,
    endDate: x.endDate ?? "",
    isCurrent: x.isCurrent,
    logoUrl: x.logoUrl ?? "",
    shortDescription: x.shortDescription,
    responsibilities: resp.map((r) => r.text),
    achievements: ach.map((a) => a.text),
    technologies: tech.map((t) => t.name),
    sortOrder: String(x.sortOrder),
  };

  return (
    <>
      <PageHeader title="Edit experience" description={`${x.jobTitle} · ${x.company}`}>
        <StatusBadge status={x.status} />
      </PageHeader>
      <ExperienceForm initial={initial} />
    </>
  );
}
