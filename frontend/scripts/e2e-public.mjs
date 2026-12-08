// Browser E2E of the public site + uploads against a running server and the real DB.
// Usage: node scripts/e2e-public.mjs <baseUrl> <email> <password>
// Verifies: public pages render DB content, publish/unpublish changes the site without a rebuild,
// drafts 404 publicly, and admin uploads reach Supabase Storage. Cleans up after itself.
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import postgres from "postgres";

const [base, email, password] = process.argv.slice(2);
const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const get = (k) => env.match(new RegExp(`^${k}=(.*)$`, "m"))?.[1].replace(/^"|"$/g, "");
const sql = postgres(get("DATABASE_URL"), { prepare: false, ssl: "require", max: 1 });
const sbOrigin = new URL(get("SUPABASE_URL")).origin;
const sbKey = get("SUPABASE_SERVICE_ROLE_KEY");
const bucket = get("SUPABASE_STORAGE_BUCKET") || "portfolio-media";

let failed = 0;
const check = (name, cond, extra = "") => {
  console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
  if (!cond) failed++;
};

// 1x1 transparent PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

const TITLE = "E2E Public Project";
const SLUG = "e2e-public-project";
const NOT_FOUND = /could not be found|not found|404/i;

const browser = await chromium.launch({
  executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
});
const admin = await (await browser.newContext()).newPage(); // logged in
const visitor = await (await browser.newContext()).newPage(); // anonymous
admin.setDefaultTimeout(20000);
visitor.setDefaultTimeout(20000);

const bodyOf = async (p, path) => {
  await p.goto(`${base}${path}`);
  return p.textContent("body");
};

async function cleanup() {
  const media = await sql`select storage_path from portfolio.media where original_name = 'e2e-pixel.png'`;
  for (const m of media) {
    await fetch(`${sbOrigin}/storage/v1/object/${bucket}/${m.storage_path}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${sbKey}`, apikey: sbKey },
    }).catch(() => {});
  }
  await sql`delete from portfolio.media where original_name = 'e2e-pixel.png'`;
  await sql`delete from portfolio.projects where slug = ${SLUG}`;
}

try {
  await cleanup();

  console.log("Anonymous visitor");
  const home = await visitor.goto(`${base}/`);
  check("home renders without login", home.status() === 200 && !visitor.url().includes("/admin/login"));
  const profile = (await sql`select full_name from portfolio.profile where id = 1`)[0];
  if (profile) check("hero shows DB profile name", (await visitor.textContent("body")).includes(profile.full_name));
  const adminRes = await visitor.goto(`${base}/admin`);
  check("/admin redirects visitor to login", visitor.url().includes("/admin/login"), String(adminRes.status()));
  const draftRows = await sql`select slug, title from portfolio.projects where status = 'draft' and slug <> ${SLUG}`;
  for (const d of draftRows) {
    const t = await bodyOf(visitor, `/projects/${d.slug}`);
    check(`existing draft /projects/${d.slug} is 404`, NOT_FOUND.test(t) && !t.includes(d.title));
    check(`draft "${d.title}" not on home`, !(await bodyOf(visitor, "/")).includes(d.title));
  }

  console.log("Admin login");
  await admin.goto(`${base}/admin/login`);
  await admin.fill('input[name="email"]', email);
  await admin.fill('input[name="password"]', password);
  await Promise.all([admin.waitForURL(`${base}/admin`), admin.click('button[type="submit"]')]);
  check("signed in", true);

  console.log("Create draft with an uploaded thumbnail");
  await admin.goto(`${base}/admin/projects/new`);
  await admin.fill('input[name="title"]', TITLE);
  await admin.fill('input[name="slug"]', SLUG);
  await admin.fill('textarea[name="shortDescription"]', "Public E2E blurb");
  await admin.locator('input[type="file"]').first().setInputFiles({ name: "e2e-pixel.png", mimeType: "image/png", buffer: PNG });
  await admin.waitForFunction(
    () => document.querySelector('input[name="thumbnailUrl"]')?.value.includes("/storage/v1/object/public/"),
  );
  const thumb = await admin.inputValue('input[name="thumbnailUrl"]');
  check("upload filled the thumbnail URL", thumb.includes(`/${bucket}/images/`) && thumb.endsWith(".png"), thumb);
  const img = await fetch(thumb);
  check("uploaded file is publicly readable", img.status === 200 && img.headers.get("content-type") === "image/png");
  check("media row recorded", (await sql`select 1 from portfolio.media where url = ${thumb}`).length === 1);
  await admin.click('button[name="intent"][value="draft"]');
  await admin.waitForURL(`${base}/admin/projects`);

  console.log("Draft is not public");
  const draftPage = await bodyOf(visitor, `/projects/${SLUG}`);
  check("draft page is 404 for visitors", NOT_FOUND.test(draftPage) && !draftPage.includes(TITLE));
  check("draft absent from home", !(await bodyOf(visitor, "/")).includes(TITLE));

  console.log("Publish -> live without redeploy");
  const proj = (await sql`select id from portfolio.projects where slug = ${SLUG}`)[0];
  await admin.goto(`${base}/admin/projects/${proj.id}`);
  await admin.click('button[name="intent"][value="publish"]');
  await admin.waitForSelector('[role="status"]');
  const pub = await bodyOf(visitor, `/projects/${SLUG}`);
  check("project page now renders", pub.includes(TITLE) && pub.includes("Public E2E blurb"));
  check("project listed on home", (await bodyOf(visitor, "/")).includes(TITLE));
  check("thumbnail used on project page", (await visitor.locator(`img[src="${thumb}"]`).count()) > 0);
  await visitor.goto(`${base}/`);
  await visitor.click(`a[href="/projects/${SLUG}"]`);
  await visitor.waitForURL(`${base}/projects/${SLUG}`);
  check("home card links to project page", (await visitor.textContent("body")).includes(TITLE));

  console.log("Unpublish -> gone again");
  await admin.goto(`${base}/admin/projects/${proj.id}`);
  await admin.click('button[name="intent"][value="draft"]');
  await admin.waitForSelector('[role="status"]');
  const gone = await bodyOf(visitor, `/projects/${SLUG}`);
  check("project page 404 after unpublish", NOT_FOUND.test(gone) && !gone.includes(TITLE));
  check("removed from home", !(await bodyOf(visitor, "/")).includes(TITLE));

  console.log("Upload guards");
  await admin.goto(`${base}/admin/projects/new`);
  await admin.locator('input[type="file"]').first().setInputFiles({
    name: "fake.png",
    mimeType: "image/png",
    buffer: Buffer.from("this is not a png"),
  });
  await admin.waitForFunction(() => /do not match|Unsupported|too large/i.test(document.body.innerText));
  check("fake image rejected (magic bytes)", /do not match/i.test(await admin.innerText("body")));
  check("no media row for rejected file", (await sql`select 1 from portfolio.media where original_name = 'fake.png'`).length === 0);
} catch (err) {
  failed++;
  console.error("ERROR", err);
} finally {
  await cleanup().catch((e) => console.error("cleanup failed", e));
  await sql`delete from portfolio.rate_limits`.catch(() => {});
  await sql.end();
  await browser.close();
}

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
