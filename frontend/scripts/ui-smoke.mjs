import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({
  executablePath: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
for (const [name, vp, reducedMotion] of [
  ["desktop", { width: 1366, height: 800 }, "no-preference"],
  ["mobile", { width: 390, height: 800 }, "no-preference"],
  ["reduced", { width: 1366, height: 800 }, "reduce"],
]) {
  const page = await browser.newPage({ viewport: vp, reducedMotion });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.mouse.move(vp.width * 0.5, vp.height * 0.5);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `shot-${name}-hero.png` });
  for (const id of ["about", "skills", "experience", "projects"]) {
    const exists = await page.evaluate((i) => !!document.getElementById(i), id);
    if (!exists) { console.log(name, id, "missing"); continue; }
    await page.evaluate((i) => document.getElementById(i).scrollIntoView(), id);
    await page.waitForTimeout(1200);
    const active = await page.evaluate(() => document.querySelector('nav [aria-current="location"]')?.textContent ?? null);
    console.log(name, id, "active nav:", active);
    await page.screenshot({ path: `shot-${name}-${id}.png` });
  }
  await page.close();
}
await browser.close();
console.log("errors:", errors.length ? errors : "none");
