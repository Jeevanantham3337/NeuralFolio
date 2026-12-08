"use server";

import { eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";

const idSchema = z.uuid();

export async function setReadAction(id: string, read: boolean): Promise<void> {
  await requireAdmin();
  const rowId = idSchema.parse(id);
  await db
    .update(schema.contactMessages)
    .set({ readAt: read ? new Date() : null })
    .where(eq(schema.contactMessages.id, rowId));
  revalidatePath("/admin", "layout");
}

export async function markAllReadAction(): Promise<void> {
  await requireAdmin();
  await db.update(schema.contactMessages).set({ readAt: new Date() }).where(isNull(schema.contactMessages.readAt));
  revalidatePath("/admin", "layout");
}

export async function deleteMessageAction(id: string): Promise<void> {
  await requireAdmin();
  const rowId = idSchema.parse(id);
  await db.delete(schema.contactMessages).where(eq(schema.contactMessages.id, rowId));
  revalidatePath("/admin", "layout");
}
