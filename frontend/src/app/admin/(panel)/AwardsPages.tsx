import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { Pencil, Plus } from "lucide-react";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { achievements, certifications } from "@/server/db/schema";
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
import { AwardForm, EMPTY_AWARD, type AwardFormData } from "./AwardForm";

type Kind = "achievements" | "certifications";
const COPY = {
  achievements: { title: "Achievements", one: "achievement", path: "/admin/achievements" },
  certifications: { title: "Certifications", one: "certification", path: "/admin/certifications" },
} as const;

async function loadAll(kind: Kind) {
  if (kind === "achievements") {
    const rows = await db.select().from(achievements).orderBy(asc(achievements.sortOrder), asc(achievements.createdAt));
    return rows.map((r) => ({ id: r.id, title: r.title, org: r.organization, date: r.awardedOn, status: r.status }));
  }
  const rows = await db.select().from(certifications).orderBy(asc(certifications.sortOrder), asc(certifications.createdAt));
  return rows.map((r) => ({ id: r.id, title: r.title, org: r.organization, date: r.issuedOn, status: r.status }));
}

async function loadOne(kind: Kind, id: string): Promise<AwardFormData | null> {
  if (kind === "achievements") {
    const [r] = await db.select().from(achievements).where(eq(achievements.id, id)).limit(1);
    return r ? toForm(r, r.awardedOn) : null;
  }
  const [r] = await db.select().from(certifications).where(eq(certifications.id, id)).limit(1);
  return r ? toForm(r, r.issuedOn) : null;
}

function toForm(
  r: {
    id: string;
    status: "draft" | "published";
    title: string;
    organization: string | null;
    description: string;
    fileUrl: string | null;
    credentialUrl: string | null;
    sortOrder: number;
  },
  date: string | null,
): AwardFormData {
  return {
    id: r.id,
    status: r.status,
    title: r.title,
    organization: r.organization ?? "",
    date: date ?? "",
    description: r.description,
    fileUrl: r.fileUrl ?? "",
    credentialUrl: r.credentialUrl ?? "",
    sortOrder: String(r.sortOrder),
  };
}

export async function AwardsListPage({ kind }: { kind: Kind }) {
  await requireAdmin();
  const c = COPY[kind];
  const rows = await loadAll(kind);
  return (
    <>
      <PageHeader title={c.title} description="Published items appear on the public site automatically.">
        <Link href={`${c.path}/new`} className={btnPrimary}>
          <Plus size={16} /> Add {c.one}
        </Link>
      </PageHeader>
      {rows.length === 0 ? (
        <EmptyState>Nothing here yet.</EmptyState>
      ) : (
        <ListCard>
          {rows.map((r, i) => (
            <ListRow key={r.id}>
              <div className="min-w-0">
                <Link href={`${c.path}/${r.id}`} className="font-medium hover:underline">
                  {r.title}
                </Link>
                <p className="truncate text-xs text-muted">
                  {[r.org, r.date].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={r.status} />
                <RowControls
                  entity={kind}
                  id={r.id}
                  label={r.title}
                  status={r.status}
                  first={i === 0}
                  last={i === rows.length - 1}
                />
                <Link href={`${c.path}/${r.id}`} className={btnIcon} title="Edit" aria-label={`Edit ${r.title}`}>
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

export async function AwardEditPage({ kind, id }: { kind: Kind; id?: string }) {
  await requireAdmin();
  const c = COPY[kind];
  let initial = EMPTY_AWARD;
  if (id) {
    if (!z.uuid().safeParse(id).success) notFound();
    const found = await loadOne(kind, id);
    if (!found) notFound();
    initial = found;
  }
  return (
    <>
      <PageHeader title={id ? `Edit ${c.one}` : `Add ${c.one}`} description={id ? initial.title : undefined} />
      <AwardForm kind={kind} initial={initial} />
    </>
  );
}
