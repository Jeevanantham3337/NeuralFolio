import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/server/db";

/**
 * Fixed-window rate limiter stored in Postgres (works across serverless instances).
 * One atomic upsert per call; the window resets once it has elapsed.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const rows = await db.execute<{ count: number; retry: number }>(sql`
    insert into portfolio.rate_limits as r (key, count, window_start)
    values (${key}, 1, now())
    on conflict (key) do update set
      count = case
        when r.window_start < now() - make_interval(secs => ${windowSeconds}::double precision) then 1
        else r.count + 1 end,
      window_start = case
        when r.window_start < now() - make_interval(secs => ${windowSeconds}::double precision) then now()
        else r.window_start end
    returning count,
      greatest(1, ceil(extract(epoch from (window_start + make_interval(secs => ${windowSeconds}::double precision) - now()))))::int as retry
  `);
  const row = rows[0];
  const count = Number(row?.count ?? 1);
  return { allowed: count <= limit, retryAfterSeconds: Number(row?.retry ?? windowSeconds) };
}

export function clientIp(h: Headers): string {
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (fwd || h.get("x-real-ip") || "unknown").slice(0, 64);
}
