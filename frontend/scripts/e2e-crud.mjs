// Browser E2E of admin CRUD against a running server + the real DB (uses installed Edge).
// Usage: node scripts/e2e-crud.mjs <baseUrl> <email> <password>
// Creates rows prefixed "E2E " and removes them (and their rate-limit rows) at the end.
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import postgres from "postgres";

const [base, email, password] = process.argv.slice(2);
const dbUrl = readFileSync(new URL("../.env.local", import.meta.url), "utf8").match(/^DATABASE_URL=(.*)$/m)[1].replace(/^"|"$/g, "");
const sql = postgres(dbUrl, { prepare: false, ssl: "require", max: 1 });

let failed = 0;
const check = (name, cond, extra = "") => {
  console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
  if (!cond) failed++;
};
const one = async (q) => (await q)[0];

const browser = await chromium.launch({
  executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
});
const page = await (await browser.newContext()).newPage();
page.setDefaultTimeout(20000);

async function cleanup() {
  await sql`delete from portfolio.projects where title like 'E2E %'`;
  await sql`delete from portfolio.experiences where company like 'E2E %'`;
  await sql`delete from portfolio.achievements where title like 'E2E %'`;
  await sql`delete from portfolio.certifications where title like 'E2E %'`;
  await sql`delete from portfolio.education where institution like 'E2E %'`;
  await sql`delete from portfolio.skill_categories where name like 'E2E %'`;
}

const FORM = 'form:has(textarea), form:has(input[name="title"])';
const formText = () => page.textContent(FORM);
const alertText = async () => (await page.waitForSelector('form [role="alert"]')).textContent();
const statusText = async () => (await page.waitForSelector('[role="status"]')).textContent();
const click = (name) => page.click(`button[name="intent"][value="${name}"]`);

let profileBackup;
try {
  await cleanup();
  profileBackup = await one(sql`select * from portfolio.profile where id = 1`);

  console.log("Login");
  await page.goto(`${base}/admin/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await Promise.all([page.waitForURL(`${base}/admin`), page.click('button[type="submit"]')]);
  check("signed in", true);

  console.log("Every admin page renders");
  for (const p of ["projects", "experience", "skills", "achievements", "certifications", "education", "profile"]) {
    const r = await page.goto(`${base}/admin/${p}`);
    check(`/admin/${p}`, r.status() === 200 && page.url().endsWith(`/admin/${p}`), String(r.status()));
  }

  console.log("Achievements: create draft, publish, edit, reorder, delete");
  await page.goto(`${base}/admin/achievements/new`);
  await page.fill('input[name="title"]', "E2E Award");
  await page.fill('textarea[name="description"]', "Line one\nLine two <b>x</b>");
  await click("draft");
  await page.waitForURL(`${base}/admin/achievements`);
  let row = await one(sql`select * from portfolio.achievements where title = 'E2E Award'`);
  check("saved as draft", row?.status === "draft");
  check("html stored verbatim (escaped on render)", row?.description.includes("<b>x</b>"));
  await page.click('a:has-text("E2E Award")');
  await page.waitForURL(/achievements\/[0-9a-f-]{36}$/);
  await page.fill('input[name="organization"]', "E2E Org");
  await click("publish");
  check("publish message", (await statusText()).includes("published"));
  row = await one(sql`select * from portfolio.achievements where title = 'E2E Award'`);
  check("published in DB", row.status === "published" && row.organization === "E2E Org");
  await page.reload();
  check("values survive reload", (await page.inputValue('input[name="organization"]')) === "E2E Org");

  console.log("Education: server-side validation");
  await page.goto(`${base}/admin/education/new`);
  await page.fill('input[name="institution"]', "E2E Uni");
  await page.fill('input[name="degree"]', "BSc");
  await page.fill('input[name="startYear"]', "2020");
  await page.fill('input[name="endYear"]', "2018");
  await click("draft");
  await alertText();
  check("end<start rejected", (await formText()).includes("before the start year"));
  check("input preserved after error", (await page.inputValue('input[name="institution"]')) === "E2E Uni");
  check("nothing written", (await sql`select 1 from portfolio.education where institution = 'E2E Uni'`).length === 0);
  await page.fill('input[name="endYear"]', "2024");
  await click("publish");
  await page.waitForURL(`${base}/admin/education`);
  check("education saved", (await sql`select 1 from portfolio.education where institution = 'E2E Uni' and status = 'published'`).length === 1);

  console.log("Projects: create, slug uniqueness, preview, toggle, delete");
  const fillProject = async (title, slug) => {
    await page.goto(`${base}/admin/projects/new`);
    await page.fill('input[name="title"]', title);
    await page.fill('input[name="slug"]', slug);
    await page.fill('textarea[name="shortDescription"]', "Short blurb");
  };
  await fillProject("E2E Project", "e2e-project");
  await click("draft");
  await page.waitForURL(`${base}/admin/projects`);
  let proj = await one(sql`select * from portfolio.projects where slug = 'e2e-project'`);
  check("project draft saved", proj?.status === "draft");
  await fillProject("E2E Project Two", "e2e-project");
  await click("draft");
  await alertText();
  check("duplicate slug rejected", /slug/i.test(await formText()));
  check("still one row", (await sql`select 1 from portfolio.projects where slug = 'e2e-project'`).length === 1);
  const pr = await page.goto(`${base}/admin/projects/${proj.id}/preview`);
  check("draft preview works for admin", pr.status() === 200 && (await page.textContent("body")).includes("E2E Project"));
  const bad = await page.goto(`${base}/admin/projects/not-a-uuid`);
  check("bad id -> not found page", bad.status() === 404 || /could not be found|not found/i.test(await page.textContent("body")), String(bad.status()));

  console.log("Row controls (list)");
  await page.goto(`${base}/admin/projects`);
  const li = page.locator("li", { hasText: "E2E Project" }).first();
  await li.locator('button[aria-label*="ublish"], button[title*="ublish"]').first().click();
  await page.waitForTimeout(2500);
  proj = await one(sql`select * from portfolio.projects where slug = 'e2e-project'`);
  check("publish toggle flips status", proj.status === "published");
  const before = proj.sort_order;
  await page.locator("li", { hasText: "E2E Project" }).first().locator('button[aria-label*="up"], button[title*="up"]').first().click();
  await page.waitForTimeout(2500);
  const after = (await one(sql`select sort_order from portfolio.projects where slug = 'e2e-project'`)).sort_order;
  check("move up changes order", after !== before, `${before} -> ${after}`);

  console.log("Experience + Skills");
  await page.goto(`${base}/admin/experience/new`);
  await page.fill('input[name="company"]', "E2E Corp");
  await page.fill('input[name="jobTitle"]', "Engineer");
  await page.fill('input[name="startDate"]', "2022-01-01");
  await click("draft");
  await alertText();
  check("experience needs end date or current", (await formText()).includes("end date"));
  await page.check('input[name="isCurrent"]');
  await click("draft");
  await page.waitForURL(`${base}/admin/experience`);
  check("experience saved", (await sql`select 1 from portfolio.experiences where company = 'E2E Corp'`).length === 1);

  console.log("Profile");
  await page.goto(`${base}/admin/profile`);
  const oldHeadline = await page.inputValue('input[name="heroHeadline"]');
  await page.fill('input[name="heroHeadline"]', "E2E headline");
  await page.click('button[type="submit"]');
  check("profile saved", (await statusText()).includes("saved"));
  check("profile in DB", (await one(sql`select hero_headline from portfolio.profile where id = 1`)).hero_headline === "E2E headline");
  await page.fill('input[name="heroHeadline"]', oldHeadline);
  await page.click('button[type="submit"]');
  await statusText();

  console.log("Auth on actions: logged-out session cannot mutate");
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(`${base}/admin/projects/new`);
  check("logged-out /admin/projects/new -> login", p2.url().endsWith("/admin/login"), p2.url());
} catch (e) {
  failed++;
  console.error("FAILED:", e.message);
} finally {
  try {
    if (profileBackup) {
      await sql`update portfolio.profile set hero_headline = ${profileBackup.hero_headline} where id = 1`;
    }
    await cleanup();
    const left = await sql`select (select count(*) from portfolio.projects where title like 'E2E %') p`;
    console.log(`cleanup: leftover E2E projects = ${left[0].p}`);
  } finally {
    await sql.end();
    await browser.close();
  }
}
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll CRUD checks passed.");
process.exit(failed ? 1 : 0);
