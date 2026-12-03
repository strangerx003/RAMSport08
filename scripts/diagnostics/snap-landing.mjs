import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-landing";
mkdirSync(out, { recursive: true });

const width = Number(process.argv[2] || 390);
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: "dark" });
const page = await ctx.newPage();
await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);

const targets = [
  ["#application", "application"],
  ["#benefits", "benefits"],
  ["#modules", "modules"],
  [".nova-contact", "contact"],
  [".nova-footer", "footer"],
];

for (const [sel, name] of targets) {
  const y = await page.evaluate(s => {
    const el = document.querySelector(s);
    if (!el) return -1;
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.round(r.top + scrollY) - 8);
  }, sel);
  if (y < 0) { console.log("missing", sel); continue; }
  await page.evaluate(v => scrollTo(0, v), y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${width}_vp_${name}.png` });
  console.log("shot", name, "at", y);
}

console.log("overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
await browser.close();
