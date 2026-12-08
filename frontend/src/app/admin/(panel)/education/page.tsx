import Link from "next/link";
import { asc } from "drizzle-orm";
import { Pencil, Plus } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { education } from "@/server/db/schema";
import { RowControls } from "@/components/admin/RowControls";
import { EmptyState, ListCard, ListRow, PageHeader, StatusBadge, btnIcon, btnPrimary } from "@/components/admin/ui";

export default async function EducationListPage() {
  await requireAdmin();
  const rows = await db.select().from(education).orderBy(asc(education.sortOrder), asc(education.createdAt));
  return (
    <>
      <PageHeader title="Education" description="Published entries appear on the public site automatically.">
        <Link href="/admin/education/new" className={btnPrimary}>
          <Plus size={16} /> Add education
        </Link>
      </PageHeader>
      {rows.length === 0 ? (
        <EmptyState>No education entries yet.</EmptyState>
      ) : (
        <ListCard>
          {rows.map((r, i) => (
            <ListRow key={r.id}>
              <div className="min-w-0">
                <Link href={`/admin/education/${r.id}`} className="font-medium hover:underline">
                  {r.degree}
                </Link>
                <p className="truncate text-xs text-muted">
                  {[r.institution, [r.startYear, r.endYear].filter(Boolean).join("–")].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={r.status} />
                <RowControls
                  entity="education"
                  id={r.id}
                  label={r.degree}
                  status={r.status}
                  first={i === 0}
                  last={i === rows.length - 1}
                />
                <Link href={`/admin/education/${r.id}`} className={btnIcon} title="Edit" aria-label={`Edit ${r.degree}`}>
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
