/**
 * Schema check against the real database. Everything runs inside a transaction that is
 * ROLLED BACK at the end, so no data is left behind. Run after `npm run db:migrate`.
 * Run: npm run db:verify
 */
import { eq } from "drizzle-orm";
import { createDb, schema as s } from "../src/client";

const { db, client } = createDb(undefined, { max: 1 });
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

class Rollback extends Error {}

let failed = 0;
const ok = (name: string) => console.log(`  ok   ${name}`);
const bad = (name: string, why: string) => {
  failed++;
  console.error(`  FAIL ${name}: ${why}`);
};
// Each check runs in a SAVEPOINT so an expected error doesn't abort the outer transaction.
async function mustReject(tx: Tx, name: string, fn: (t: Tx) => Promise<unknown>) {
  try {
    await tx.transaction(async (t) => fn(t as Tx));
    bad(name, "was accepted but should be rejected");
  } catch {
    ok(name);
  }
}
async function mustAccept(tx: Tx, name: string, fn: (t: Tx) => Promise<unknown>) {
  try {
    await tx.transaction(async (t) => fn(t as Tx));
    ok(name);
  } catch (e) {
    bad(name, String((e as Error).cause ?? e));
  }
}

try {
  await db.transaction(async (tx) => {
    console.log("Constraints");
    await tx.delete(s.profile); // rolled back; lets the singleton test run on a seeded DB
    await mustAccept(tx, "profile row id=1", (t) =>
      t.insert(s.profile).values({ id: 1, fullName: "A", title: "B", heroHeadline: "C", email: "a@b.co" }),
    );
    await mustReject(tx, "profile singleton (id=2 rejected)", (t) =>
      t.insert(s.profile).values({ id: 2, fullName: "A", title: "B", heroHeadline: "C", email: "a@b.co" }),
    );
    await tx.insert(s.projects).values({ slug: "verify-tmp-project", title: "P" });
    await mustReject(tx, "duplicate slug rejected", (t) =>
      t.insert(s.projects).values({ slug: "verify-tmp-project", title: "Q" }),
    );
    await mustReject(tx, "invalid slug rejected", (t) => t.insert(s.projects).values({ slug: "Bad Slug!", title: "Q" }));
    await mustReject(tx, "experience end before start rejected", (t) =>
      t.insert(s.experiences).values({ company: "c", jobTitle: "j", startDate: "2024-05-01", endDate: "2024-01-01" }),
    );
    await mustReject(tx, "experience current + end date rejected", (t) =>
      t.insert(s.experiences).values({ company: "c", jobTitle: "j", startDate: "2024-01-01", endDate: "2024-05-01", isCurrent: true }),
    );
    await mustAccept(tx, "project defaults to draft", async (t) => {
      const [p] = await t.select().from(s.projects).where(eq(s.projects.slug, "verify-tmp-project"));
      if (p?.status !== "draft") throw new Error(`status was ${p?.status}`);
    });

    console.log("Relations");
    await mustAccept(tx, "cascade delete removes project technologies", async (t) => {
      const [p] = await t.select().from(s.projects).where(eq(s.projects.slug, "verify-tmp-project"));
      await t.insert(s.projectTechnologies).values({ projectId: p!.id, name: "TS" });
      await t.delete(s.projects).where(eq(s.projects.id, p!.id));
      const left = await t.select().from(s.projectTechnologies).where(eq(s.projectTechnologies.projectId, p!.id));
      if (left.length) throw new Error("orphan rows remained");
    });
    await mustReject(tx, "duplicate skill name within category rejected", async (t) => {
      const [c] = await t.insert(s.skillCategories).values({ name: "__verify__" }).returning();
      await t.insert(s.skills).values({ categoryId: c!.id, name: "Py" });
      await t.insert(s.skills).values({ categoryId: c!.id, name: "Py" });
    });
    await mustReject(tx, "session without user rejected (FK)", (t) =>
      t.insert(s.adminSessions).values({
        userId: "00000000-0000-0000-0000-000000000000",
        tokenHash: "x".repeat(64),
        expiresAt: new Date(),
      }),
    );

    throw new Rollback(); // discard everything
  });
} catch (e) {
  if (!(e instanceof Rollback)) throw e;
} finally {
  await client.end();
}

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log("\nAll schema checks passed (changes rolled back).");
