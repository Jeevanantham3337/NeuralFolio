// Browser E2E of the contact form + admin messages against a running server and the real DB.
// Usage: node scripts/e2e-contact.mjs <baseUrl> <email> <password>
// Test messages use the sender domain @e2e.test and are removed at the end.
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import postgres from "postgres";

const [base, email, password] = process.argv.slice(2);
const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const dbUrl = env.match(/^DATABASE_URL=(.*)$/m)[1].replace(/^"|"$/g, "");
const sql = postgres(dbUrl, { prepare: false, ssl: "require", max: 1 });

let failed = 0;
const check = (name, cond, extra = "") => {
  console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
  if (!cond) failed++;
};
const count = async (where) => Number((await sql`select count(*)::int as n from portfolio.contact_messages where ${where}`)[0].n);
const e2e = sql`email like '%@e2e.test'`;

const browser = await chromium.launch({
  executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
});
const visitor = await (await browser.newContext()).newPage();
const admin = await (await browser.newContext()).newPage();
visitor.setDefaultTimeout(20000);
admin.setDefaultTimeout(20000);

async function cleanup() {
  await sql`delete from portfolio.contact_messages where email like '%@e2e.test'`;
  await sql`delete from portfolio.rate_limits where key like 'contact:%'`;
}

async function submit(page, f) {
  await page.goto(`${base}/?t=${Date.now()}${Math.random().toString(36).slice(2)}#contact`);
  await page.fill('form[aria-label="Contact form"] input[name="name"]', f.name ?? "E2E Sender");
  await page.fill('form[aria-label="Contact form"] input[name="email"]', f.email);
  await page.fill('form[aria-label="Contact form"] input[name="subject"]', f.subject ?? "E2E subject");
  await page.fill('form[aria-label="Contact form"] textarea[name="message"]', f.message ?? "Hello, this is an E2E test message.");
  if (f.website) await page.evaluate((v) => (document.querySelector('input[name="website"]').value = v), f.website);
  await page.click('form[aria-label="Contact form"] button[type="submit"]');
}

try {
  await cleanup();

  console.log("Valid submission");
  await submit(visitor, { email: "ok@e2e.test", subject: "E2E hello", message: "Line one\n<script>alert(1)</script>" });
  await visitor.waitForSelector("text=Message sent");
  check("success state shown", true);
  const saved = (await sql`select * from portfolio.contact_messages where email = 'ok@e2e.test'`)[0];
  check("message persisted", !!saved && saved.subject === "E2E hello" && saved.read_at === null);
  check("html stored verbatim", saved?.message.includes("<script>"));

  console.log("Validation");
  await submit(visitor, { email: "short@e2e.test", message: "tiny" });
  await visitor.waitForTimeout(1500);
  // The browser's minLength blocks tiny messages client-side; bypass it to test the server.
  await visitor.evaluate(() => document.querySelector('form[aria-label="Contact form"]').setAttribute("novalidate", ""));
  await visitor.click('form[aria-label="Contact form"] button[type="submit"]');
  await visitor.waitForSelector("text=at least 10 characters");
  check("server rejects short message", (await count(sql`email = 'short@e2e.test'`)) === 0);

  console.log("Honeypot");
  await submit(visitor, { email: "bot@e2e.test", website: "http://spam.example" });
  await visitor.waitForSelector("text=Message sent");
  check("bot sees success but nothing stored", (await count(sql`email = 'bot@e2e.test'`)) === 0);

  console.log("Rate limits");
  await sql`delete from portfolio.rate_limits where key like 'contact:%'`;
  for (let i = 0; i < 4; i++) {
    await submit(visitor, { email: "flood@e2e.test", subject: `flood ${i}` });
    await visitor.waitForSelector("text=/Message sent|Too many messages/");
  }
  check("per-email limit stops at 3", (await count(sql`email = 'flood@e2e.test'`)) === 3);
  await sql`delete from portfolio.rate_limits where key like 'contact:%'`;
  for (let i = 0; i < 6; i++) {
    await submit(visitor, { email: `ip${i}@e2e.test`, subject: `ip ${i}` });
    await visitor.waitForSelector("text=/Message sent|Too many messages/");
  }
  check("per-IP limit stops at 5", (await count(sql`email like 'ip_@e2e.test'`)) === 5);

  console.log("Admin access control");
  const anon = await visitor.goto(`${base}/admin/messages`);
  check("visitor cannot open /admin/messages", visitor.url().includes("/admin/login"), String(anon.status()));

  console.log("Admin messages");
  await admin.goto(`${base}/admin/login`);
  await admin.fill('input[name="email"]', email);
  await admin.fill('input[name="password"]', password);
  await Promise.all([admin.waitForURL(`${base}/admin`), admin.click('button[type="submit"]')]);
  await admin.goto(`${base}/admin/messages`);
  // The page streams in behind Suspense; wait for the list instead of reading immediately.
  await admin.waitForSelector('a:has-text("E2E hello")').catch(() => {});
  const body = await admin.innerText("body");
  check("list shows the message", body.includes("E2E hello") && body.includes("ok@e2e.test"));
  check("sidebar badge present", (await admin.locator('a[href="/admin/messages"] [aria-label$="unread"]').count()) > 0);
  await admin.click('a:has-text("E2E hello")');
  await admin.waitForURL(/messages\/[0-9a-f-]{36}$/);
  check("detail shows text, not executed HTML", (await admin.innerText("body")).includes("<script>alert(1)</script>"));
  await admin.waitForTimeout(2500);
  check("opening marks it read", (await sql`select read_at from portfolio.contact_messages where email = 'ok@e2e.test'`)[0].read_at !== null);
  await admin.click('button:has-text("Mark unread")');
  await admin.waitForSelector('button:has-text("Mark read")');
  check("mark unread works", (await sql`select read_at from portfolio.contact_messages where email = 'ok@e2e.test'`)[0].read_at === null);
  admin.once("dialog", (d) => d.accept());
  await admin.click('button[title="Delete message"]');
  await admin.waitForURL(`${base}/admin/messages`);
  check("delete removes it", (await count(sql`email = 'ok@e2e.test'`)) === 0);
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
