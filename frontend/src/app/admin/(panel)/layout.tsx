import { Suspense, type ReactNode } from "react";
import { count, isNull } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { logoutAction } from "../actions";
import { AdminShell } from "./AdminShell";

// Session access is request-time data, so it lives behind a Suspense boundary.
async function Gate({ children }: { children: ReactNode }) {
  const admin = await requireAdmin(); // validates the session in the DB; redirects if invalid
  const [row] = await db
    .select({ n: count() })
    .from(schema.contactMessages)
    .where(isNull(schema.contactMessages.readAt));
  return (
    <AdminShell email={admin.email} logout={logoutAction} unread={row?.n ?? 0}>
      {children}
    </AdminShell>
  );
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted">Loading…</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
