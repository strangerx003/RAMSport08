import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-snaps";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const width = Number(process.argv[2] || 390);

for (const theme of ["dark", "light"]) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  await ctx.addInitScript(t => {
    try {
      localStorage.setItem("ramsport-theme", t);
      sessionStorage.setItem("ramsport-tab-session", "active");
      document.cookie = "ramsport-theme=" + t + "; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  }, theme);
  const page = await ctx.newPage();

  for (const route of ["/dashboard", "/rbd", "/mil-std-217f", "/fmeca", "/weibull", "/data-register", "/lcc-cm", "/spare-parts"]) {
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".page-content", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `${out}/${theme}${route.replace(/\//g, "_")}.png` });
  }

  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${theme}_landing.png` });

  await ctx.close();
}

await browser.close();
console.log("snaps written to", out);
