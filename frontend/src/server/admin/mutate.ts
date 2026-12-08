import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db";

/** Names equal the real table names in the `portfolio` schema (used as quoted identifiers). */
export const ENTITIES = [
  "projects",
  "experiences",
  "achievements",
  "certifications",
  "education",
  "skill_categories",
  "skills",
] as const;
export type Entity = (typeof ENTITIES)[number];

/**
 * Makes admin changes visible on the public site: invalidates the `content` cache tag
 * (used by public data fetchers from Phase 5) and every cached route.
 */
export function revalidatePublic() {
  updateTag("content");
  revalidatePath("/", "layout");
}

/** Next sort_order for appending a row (optionally within a scope, e.g. a skill category). */
export async function nextSortOrder(entity: Entity, scope: SQL = sql``): Promise<number> {
  const rows = await db.execute<{ n: number }>(
    sql`select coalesce(max(sort_order) + 1, 0)::int as n from portfolio.${sql.identifier(entity)} ${scope}`,
  );
  return Number(rows[0]?.n ?? 0);
}
