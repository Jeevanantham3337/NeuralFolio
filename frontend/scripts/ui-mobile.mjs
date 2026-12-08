import { chromium, devices } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({
  executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
});
const errors = [];
const profiles = {
  "iPhone SE (320-375)": { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  "Pixel 7 (412)": { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true },
  "Small 320": { viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  "iPad (768)": { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
for (const [name, opts] of Object.entries(profiles)) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);

  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    offenders: [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
      .slice(0, 5)
      .map((el) => `${el.tagName}.${String(el.className).slice(0, 50)}`),
  }));
  console.log(name, "overflow:", overflow.scrollW > overflow.clientW ? overflow : "none");

  // mobile menu
  const burger = page.locator('button[aria-controls="mobile-nav"]');
  if (await burger.isVisible()) {
    await burger.tap();
    await page.waitForTimeout(300);
    const items = await page.locator("#mobile-nav a").count();
    await page.locator("#mobile-nav a", { hasText: "Projects" }).first().tap();
    await page.waitForTimeout(1500);
    const y = await page.evaluate(() => document.getElementById("projects")?.getBoundingClientRect().top);
    const menuOpen = await page.locator("#mobile-nav").count();
    console.log(name, `menu items=${items} projectsTop=${Math.round(y)} menuClosedAfterTap=${menuOpen === 0}`);
  } else console.log(name, "desktop nav shown");

  // tap target sizes (min 24px) for interactive elements in view of key sections
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("a,button")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.height < 24 || r.width < 24) && getComputedStyle(el).display !== "inline";
      })
      .slice(0, 5)
      .map((el) => `${el.tagName} ${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 25)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`),
  );
  console.log(name, "small tap targets:", small.length ? small : "none");

  // skills: tap a skill chip on narrow screens
  await page.evaluate(() => document.getElementById("skills")?.scrollIntoView());
  await page.waitForTimeout(800);
  const chip = page.locator("#skills button[aria-pressed]").first();
  if (await chip.isVisible().catch(() => false)) {
    await chip.tap();
    await page.waitForTimeout(300);
    console.log(name, "skill tap ->", (await page.locator("#skills aside").innerText()).split("\n")[0]);
  }
  await page.screenshot({ path: `mobile-${name.replace(/\W+/g, "_")}.png`, fullPage: false });
  await ctx.close();
}
await browser.close();
console.log("errors:", errors.length ? errors : "none");
