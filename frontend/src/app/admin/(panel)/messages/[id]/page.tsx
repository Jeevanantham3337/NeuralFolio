import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { btnGhost } from "@/components/admin/ui";
import { deleteMessageAction, setReadAction } from "../actions";
import { MarkReadOnOpen } from "./MarkReadOnOpen";

export default async function MessageDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [m] = await db.select().from(schema.contactMessages).where(eq(schema.contactMessages.id, id)).limit(1);
  if (!m) notFound();

  async function toggleRead() {
    "use server";
    await setReadAction(id, !m.readAt);
  }
  async function remove() {
    "use server";
    await deleteMessageAction(id);
    redirect("/admin/messages");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {!m.readAt && <MarkReadOnOpen id={m.id} />}
      <Link href="/admin/messages" className="text-sm text-muted hover:text-white">
        ← All messages
      </Link>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{m.subject}</h1>
        <p className="mt-2 text-sm text-muted">
          From {m.name} &lt;<a className="text-cyan hover:underline" href={`mailto:${m.email}`}>{m.email}</a>&gt; ·{" "}
          {m.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC
        </p>
      </header>
      {/* Rendered as text (React escapes it), never as HTML. */}
      <div className="glass whitespace-pre-wrap break-words rounded-2xl p-6 text-slate-200">{m.message}</div>
      <p className="text-xs text-muted">
        IP {m.ip ?? "unknown"} · {m.readAt ? "Read" : "Unread"}
      </p>
      <div className="flex flex-wrap gap-2">
        <a className={btnGhost} href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + m.subject)}`}>
          Reply by email
        </a>
        <form action={toggleRead}>
          <button className={btnGhost}>{m.readAt ? "Mark unread" : "Mark read"}</button>
        </form>
        <form action={remove}>
          <ConfirmButton title="Delete message" message="Delete this message permanently?" className={btnGhost}>
            Delete
          </ConfirmButton>
        </form>
      </div>
    </div>
  );
}
