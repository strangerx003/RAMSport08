import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-header";
const browser = await chromium.launch({ channel: "chrome", headless: true });

for (const cfg of [
  { name: "1440-menu", width: 1440, height: 900 },
  { name: "390-menu", width: 390, height: 844 },
]) {
  const ctx = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("ramsport-theme", "light");
      document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  });
  await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {} });
  const page = await ctx.newPage();
  await page.goto(base + "/data-register", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".page-content", { timeout: 25000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector(".app-loading-shell"), null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(900);
  await page.locator(".register-filter").nth(1).click();
  await page.waitForTimeout(300);
  const report = await page.evaluate(() => {
    const menu = document.querySelector(".register-filter-menu");
    if (!menu) return { noMenu: true };
    const r = menu.getBoundingClientRect();
    return {
      menu: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
      viewport: [innerWidth, innerHeight],
      clippedLeft: r.left < 0,
      clippedRight: r.right > innerWidth,
      visible: getComputedStyle(menu).display !== "none",
    };
  });
  console.log(cfg.name, JSON.stringify(report));
  await page.screenshot({ path: `${out}/data-register-${cfg.name}.png`, clip: { x: 0, y: 0, width: cfg.width, height: Math.min(cfg.height, 560) }, animations: "disabled" }).catch(e => console.log("SHOTERR", e.message.split("\n")[0]));
  await ctx.close();
}

await browser.close();
