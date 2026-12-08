import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { projectImages, projects, projectTechnologies } from "@/server/db/schema";
import { PageHeader, StatusBadge } from "@/components/admin/ui";
import { ProjectForm, type ProjectFormData } from "../ProjectForm";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [p] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!p) notFound();
  const [techs, imgs] = await Promise.all([
    db.select().from(projectTechnologies).where(eq(projectTechnologies.projectId, id)).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(projectImages).where(eq(projectImages.projectId, id)).orderBy(asc(projectImages.sortOrder)),
  ]);

  const initial: ProjectFormData = {
    id: p.id,
    status: p.status,
    title: p.title,
    slug: p.slug,
    category: p.category ?? "",
    shortDescription: p.shortDescription,
    detailedDescription: p.detailedDescription,
    problemStatement: p.problemStatement,
    solution: p.solution,
    technicalImplementation: p.technicalImplementation,
    technologies: techs.map((t) => t.name),
    thumbnailUrl: p.thumbnailUrl ?? "",
    images: imgs.map((i) => ({ url: i.url, alt: i.altText })),
    githubUrl: p.githubUrl ?? "",
    liveUrl: p.liveUrl ?? "",
    isFeatured: p.isFeatured,
    startDate: p.startDate ?? "",
    completionDate: p.completionDate ?? "",
    sortOrder: String(p.sortOrder),
  };

  return (
    <>
      <PageHeader title="Edit project" description={p.title}>
        <StatusBadge status={p.status} />
      </PageHeader>
      <ProjectForm initial={initial} />
    </>
  );
}
