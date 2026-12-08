import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { projectImages, projects, projectTechnologies } from "@/server/db/schema";
import { ProjectView } from "@/components/project/ProjectView";
import { StatusBadge, btnGhost } from "@/components/admin/ui";

/** Renders a project exactly as visitors will see it, including drafts. Admin-only. */
export default async function ProjectPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [p] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!p) notFound();
  const [techs, imgs] = await Promise.all([
    db.select().from(projectTechnologies).where(eq(projectTechnologies.projectId, id)).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(projectImages).where(eq(projectImages.projectId, id)).orderBy(asc(projectImages.sortOrder)),
  ]);

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm">
        <div className="flex items-center gap-3">
          <StatusBadge status={p.status} />
          <span className="text-amber-100">
            {p.status === "published" ? "Preview of the live page." : "Draft preview. Not visible to the public until you publish."}
          </span>
        </div>
        <Link href={`/admin/projects/${p.id}`} className={btnGhost}>
          Back to editor
        </Link>
      </div>
      <ProjectView
        project={{
          title: p.title,
          category: p.category,
          shortDescription: p.shortDescription,
          detailedDescription: p.detailedDescription,
          problemStatement: p.problemStatement,
          solution: p.solution,
          technicalImplementation: p.technicalImplementation,
          thumbnailUrl: p.thumbnailUrl,
          githubUrl: p.githubUrl,
          liveUrl: p.liveUrl,
          startDate: p.startDate,
          completionDate: p.completionDate,
          technologies: techs.map((t) => t.name),
          images: imgs.map((i) => ({ url: i.url, altText: i.altText })),
        }}
      />
    </>
  );
}
