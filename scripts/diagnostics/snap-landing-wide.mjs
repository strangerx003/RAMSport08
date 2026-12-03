import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-landing";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const width of [768, 1024, 1440]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark", deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/${width}_landing_top.png` });
  const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(width, "overflow", o);
  await ctx.close();
}
await browser.close();
