// Browser end-to-end check of admin auth against a running server (uses installed Edge).
// Usage: node scripts/e2e-admin.mjs <baseUrl> <email> <password>
import { chromium } from "playwright-core";

const [base, email, password] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  headless: true,
});
let failed = 0;
const check = (name, cond, extra = "") => {
  console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
  if (!cond) failed++;
};

const ctx = await browser.newContext();
const page = await ctx.newPage();

console.log("Unauthenticated");
await page.goto(`${base}/admin`);
check("/admin redirects to login", page.url().endsWith("/admin/login"), page.url());

console.log("Bad credentials");
await page.fill('input[name="email"]', email);
await page.fill('input[name="password"]', "definitely-wrong-password");
await page.click('button[type="submit"]');
await page.waitForSelector('form [role="alert"]', { timeout: 15000 });
check("generic error shown", (await page.textContent('form [role="alert"]')).includes("Invalid email or password"));
check("still on login", page.url().endsWith("/admin/login"));

await page.fill('input[name="email"]', "nobody@example.test");
await page.fill('input[name="password"]', "definitely-wrong-password");
await page.click('button[type="submit"]');
await page.waitForTimeout(2500);
check("unknown email gets the same message", (await page.textContent('form [role="alert"]')).includes("Invalid email or password"));

console.log("Good credentials");
await page.fill('input[name="email"]', email);
await page.fill('input[name="password"]', password);
await Promise.all([page.waitForURL(`${base}/admin`, { timeout: 20000 }), page.click('button[type="submit"]')]);
await page.waitForSelector("text=Total projects", { timeout: 20000 });
check("dashboard rendered", true);
const body = await page.textContent("body");
check("seeded stats visible", body.includes("Published projects") && body.includes("Draft projects"));
check("sidebar present", body.includes("Sign out"));

const cookies = await ctx.cookies();
const sess = cookies.find((c) => c.name.includes("portfolio_session"));
check("session cookie set", !!sess, sess?.name);
check("cookie HttpOnly", !!sess?.httpOnly);
check("cookie SameSite=Lax", sess?.sameSite === "Lax", String(sess?.sameSite));
check("cookie not readable from JS", !(await page.evaluate(() => document.cookie)).includes("portfolio_session"));

console.log("Persistence and logout");
await page.reload();
await page.waitForSelector("text=Total projects", { timeout: 20000 });
check("session survives reload", true);

const savedCookie = { ...sess };
await page.click("text=Sign out >> nth=0");
await page.waitForURL(/\/admin\/login$/, { timeout: 20000 });
check("sign out returns to login", true);

await page.goto(`${base}/admin`);
check("/admin blocked after logout", page.url().endsWith("/admin/login"), page.url());

// Replay the old token: must be rejected by the DB (cookie deleted client-side is not enough).
const ctx2 = await browser.newContext();
await ctx2.addCookies([savedCookie]);
const p2 = await ctx2.newPage();
await p2.goto(`${base}/admin`);
await p2.waitForTimeout(2500);
const t2 = await p2.textContent("body");
check("revoked token replay does not show dashboard", !t2.includes("Total projects"));
check("revoked token replay ends at login", p2.url().endsWith("/admin/login"), p2.url());

await browser.close();
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll auth checks passed.");
process.exit(failed ? 1 : 0);
