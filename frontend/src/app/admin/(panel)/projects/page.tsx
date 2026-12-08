import Link from "next/link";
import { asc } from "drizzle-orm";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { projects } from "@/server/db/schema";
import { RowControls } from "@/components/admin/RowControls";
import {
  EmptyState,
  ListCard,
  ListRow,
  PageHeader,
  StatusBadge,
  btnIcon,
  btnPrimary,
} from "@/components/admin/ui";

export default async function ProjectsPage() {
  await requireAdmin();
  const rows = await db
    .select({
      id: projects.id,
      title: projects.title,
      slug: projects.slug,
      category: projects.category,
      status: projects.status,
      isFeatured: projects.isFeatured,
    })
    .from(projects)
    .orderBy(asc(projects.sortOrder), asc(projects.createdAt));

  return (
    <>
      <PageHeader title="Projects" description="Published projects appear on the public site. Drafts are never public.">
        <Link href="/admin/projects/new" className={btnPrimary}>
          <Plus size={16} /> New project
        </Link>
      </PageHeader>
      {rows.length === 0 ? (
        <EmptyState>No projects yet. Create your first one.</EmptyState>
      ) : (
        <ListCard>
          {rows.map((p, i) => (
            <ListRow key={p.id}>
              <div className="min-w-0">
                <Link href={`/admin/projects/${p.id}`} className="font-medium hover:underline">
                  {p.title}
                </Link>
                <p className="truncate text-xs text-muted">
                  /{p.slug}
                  {p.category ? ` · ${p.category}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={p.status} />
                <RowControls
                  entity="projects"
                  id={p.id}
                  label={p.title}
                  status={p.status}
                  featured={p.isFeatured}
                  first={i === 0}
                  last={i === rows.length - 1}
                />
                <Link href={`/admin/projects/${p.id}/preview`} className={btnIcon} title="Preview" aria-label={`Preview ${p.title}`}>
                  <ExternalLink size={16} />
                </Link>
                <Link href={`/admin/projects/${p.id}`} className={btnIcon} title="Edit" aria-label={`Edit ${p.title}`}>
                  <Pencil size={16} />
                </Link>
              </div>
            </ListRow>
          ))}
        </ListCard>
      )}
    </>
  );
}
