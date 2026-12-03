import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-wide";
mkdirSync(out, { recursive: true });

const widths = (process.argv[2] || "768,1024,1440").split(",").map(Number);
const routes = (process.argv[3] || "/dashboard,/rbd,/fta,/mil-std-217f,/fmeca,/weibull,/data-register,/lcc-pm,/lcc-cm,/spare-parts").split(",");

const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const width of widths) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark", deviceScaleFactor: 1 });
  await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("ramsport-theme", "dark");
      sessionStorage.setItem("ramsport-tab-session", "active");
      document.cookie = "ramsport-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  });
  const page = await ctx.newPage();
  for (const route of routes) {
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `${out}/${width}${route.replace(/\//g, "_")}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log("wide snaps written to", out);
