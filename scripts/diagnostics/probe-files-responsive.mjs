import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });

for (const width of [390, 768, 1024, 1440]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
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
  await page.waitForSelector(".fb-explorer", { timeout: 30000 });
  await page.waitForTimeout(600);
  const report = await page.evaluate(() => {
    const cols = document.querySelector(".fb-columns");
    const row = document.querySelector(".fb-row");
    const sidebar = document.querySelector(".fb-sidebar");
    return {
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      columns: cols ? [...cols.children].filter(c => getComputedStyle(c).display !== "none").map(c => ({
        label: c.textContent?.trim() || "check",
        width: Math.round(c.getBoundingClientRect().width),
      })) : [],
      rowHeight: row ? Math.round(row.getBoundingClientRect().height) : null,
      sidebar: sidebar ? getComputedStyle(sidebar).display : null,
      sizeSummary: document.querySelectorAll(".fb-size-summary").length,
      tabs: document.querySelectorAll(".fb-tabs").length,
    };
  });
  console.log(width, JSON.stringify(report));
  await ctx.close();
}

await browser.close();
