import Link from "next/link";
import { desc, isNull, sql } from "drizzle-orm";
import { Mail } from "lucide-react";
import { db, schema } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { EmptyState, ListCard, ListRow, PageHeader, btnGhost } from "@/components/admin/ui";
import { markAllReadAction } from "./actions";

const fmt = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";

export default async function MessagesPage() {
  await requireAdmin();
  const [rows, [unread]] = await Promise.all([
    db
      .select()
      .from(schema.contactMessages)
      // Unread first, then newest first.
      .orderBy(sql`${schema.contactMessages.readAt} is not null`, desc(schema.contactMessages.createdAt))
      .limit(200),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.contactMessages).where(isNull(schema.contactMessages.readAt)),
  ]);

  return (
    <>
      <PageHeader title="Messages" description={`${unread?.n ?? 0} unread · showing up to 200 most relevant messages`}>
        {(unread?.n ?? 0) > 0 && (
          <form action={markAllReadAction}>
            <button className={btnGhost}>Mark all read</button>
          </form>
        )}
      </PageHeader>
      {rows.length === 0 ? (
        <EmptyState>No messages yet. Submissions from the public contact form appear here.</EmptyState>
      ) : (
        <ListCard>
          {rows.map((m) => (
            <ListRow key={m.id}>
              <Link href={`/admin/messages/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Mail size={16} className={m.readAt ? "text-muted" : "text-cyan"} />
                <div className="min-w-0">
                  <p className={`truncate text-sm ${m.readAt ? "text-slate-300" : "font-semibold"}`}>{m.subject}</p>
                  <p className="truncate text-xs text-muted">
                    {m.name} · {m.email}
                  </p>
                </div>
              </Link>
              <time className="shrink-0 text-xs text-muted" dateTime={m.createdAt.toISOString()}>
                {fmt(m.createdAt)}
              </time>
            </ListRow>
          ))}
        </ListCard>
      )}
    </>
  );
}
