"use server";

import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth/session";
import { ENTITIES, revalidatePublic, type Entity } from "@/server/admin/mutate";

/**
 * Generic row actions shared by every admin list. Each one re-checks the admin session and
 * validates its arguments. The entity name is whitelisted before it is used as an identifier.
 */
const entitySchema = z.enum(ENTITIES);
const idSchema = z.uuid();
const WITH_STATUS = new Set<Entity>(["projects", "experiences", "achievements", "certifications", "education"]);
const tbl = (e: Entity) => sql`portfolio.${sql.identifier(e)}`;

export async function moveAction(entity: string, id: string, direction: string): Promise<void> {
  await requireAdmin();
  const e = entitySchema.parse(entity);
  const rowId = idSchema.parse(id);
  const dir = z.enum(["up", "down"]).parse(direction);

  await db.transaction(async (tx) => {
    // Skills are ordered within their category; everything else globally.
    const scope =
      e === "skills"
        ? sql`where category_id = (select category_id from portfolio.skills where id = ${rowId})`
        : sql``;
    const rows = Array.from(
      await tx.execute<{ id: string; sort_order: number }>(
        sql`select id, sort_order from ${tbl(e)} ${scope} order by sort_order, id for update`,
      ),
    );
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(rowId);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    // Renumber 0..n-1 so ties and gaps never cause a no-op swap.
    for (let pos = 0; pos < ids.length; pos++) {
      if (rows[pos]?.id === ids[pos] && rows[pos]?.sort_order === pos) continue;
      await tx.execute(sql`update ${tbl(e)} set sort_order = ${pos} where id = ${ids[pos]}`);
    }
  });
  revalidatePublic();
}

export async function statusAction(entity: string, id: string, status: string): Promise<void> {
  await requireAdmin();
  const e = entitySchema.parse(entity);
  if (!WITH_STATUS.has(e)) throw new Error("This entity has no publication status");
  const rowId = idSchema.parse(id);
  const s = z.enum(["draft", "published"]).parse(status);
  const publishedAt =
    e === "projects" && s === "published" ? sql`, published_at = coalesce(published_at, now())` : sql``;
  await db.execute(
    sql`update ${tbl(e)} set status = ${s}::portfolio.publication_status, updated_at = now() ${publishedAt} where id = ${rowId}`,
  );
  revalidatePublic();
}

export async function deleteAction(entity: string, id: string): Promise<void> {
  await requireAdmin();
  const e = entitySchema.parse(entity);
  const rowId = idSchema.parse(id);
  await db.execute(sql`delete from ${tbl(e)} where id = ${rowId}`); // child rows cascade
  revalidatePublic();
}

export async function featuredAction(id: string): Promise<void> {
  await requireAdmin();
  const rowId = idSchema.parse(id);
  await db.execute(
    sql`update portfolio.projects set is_featured = not is_featured, updated_at = now() where id = ${rowId}`,
  );
  revalidatePublic();
}

export async function enabledAction(entity: string, id: string): Promise<void> {
  await requireAdmin();
  const e = z.enum(["skill_categories", "skills"]).parse(entity);
  const rowId = idSchema.parse(id);
  await db.execute(sql`update ${tbl(e)} set enabled = not enabled, updated_at = now() where id = ${rowId}`);
  revalidatePublic();
}
