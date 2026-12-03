import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const routes = ["/weibull", "/fmeca", "/mil-std-217f", "/lcc-pm", "/lcc-cm", "/spare-parts", "/data-register"];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "dark");
    sessionStorage.setItem("ramsport-tab-session", "active");
    document.cookie = "ramsport-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
for (const route of routes) {
  const page = await ctx.newPage();
  await page.goto(base + route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1600);
  const info = await page.evaluate(() => [...document.querySelectorAll("table")].map(table => {
    const th = table.tHead?.rows[0]?.cells[0];
    return {
      cls: table.className || "(none)",
      cols: table.querySelectorAll(":scope > colgroup > col").length,
      cells: table.tHead?.rows[0]?.cells.length ?? 0,
      generic: th?.querySelectorAll(".table-column-resizer").length ?? 0,
      custom: th?.querySelectorAll(".weibull-column-resizer,.fmeca-column-resizer,.col-resizer").length ?? 0,
      layout: getComputedStyle(table).tableLayout,
      width: getComputedStyle(table).width,
      minWidth: getComputedStyle(table).minWidth,
    };
  }));
  console.log(route, JSON.stringify(info));
  await page.close();
}
await browser.close();
