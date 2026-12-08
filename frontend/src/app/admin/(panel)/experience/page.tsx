import Link from "next/link";
import { asc } from "drizzle-orm";
import { Pencil, Plus } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { experiences } from "@/server/db/schema";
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

export default async function ExperiencePage() {
  await requireAdmin();
  const rows = await db
    .select()
    .from(experiences)
    .orderBy(asc(experiences.sortOrder), asc(experiences.createdAt));

  return (
    <>
      <PageHeader title="Experience" description="The order here is the order on the public timeline.">
        <Link href="/admin/experience/new" className={btnPrimary}>
          <Plus size={16} /> Add experience
        </Link>
      </PageHeader>
      {rows.length === 0 ? (
        <EmptyState>No experience yet.</EmptyState>
      ) : (
        <ListCard>
          {rows.map((x, i) => (
            <ListRow key={x.id}>
              <div className="min-w-0">
                <Link href={`/admin/experience/${x.id}`} className="font-medium hover:underline">
                  {x.jobTitle} · {x.company}
                </Link>
                <p className="text-xs text-muted">
                  {x.startDate} – {x.isCurrent ? "Present" : (x.endDate ?? "?")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={x.status} />
                <RowControls
                  entity="experiences"
                  id={x.id}
                  label={`${x.jobTitle} at ${x.company}`}
                  status={x.status}
                  first={i === 0}
                  last={i === rows.length - 1}
                />
                <Link href={`/admin/experience/${x.id}`} className={btnIcon} title="Edit" aria-label={`Edit ${x.jobTitle}`}>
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
