import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    sessionStorage.setItem("ramsport-tab-session", "active");
    document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
const page = await ctx.newPage();
await page.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".file-manager", { timeout: 20000 });
await page.locator('.fb-nav button[aria-label="Back"]').hover();
await page.waitForTimeout(1000);
await page.screenshot({ path: "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files/tooltip.png" });
const info = await page.evaluate(() => {
  const el = document.querySelector('[data-slot="tooltip-content"]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { text: el.textContent, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color };
});
console.log(JSON.stringify(info));
await browser.close();
