import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
  await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  await ctx.addInitScript(t => {
    try {
      localStorage.setItem("ramsport-theme", t);
      sessionStorage.setItem("ramsport-tab-session", "active");
      document.cookie = "ramsport-theme=" + t + "; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  }, theme);
  const page = await ctx.newPage();
  await page.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".fb-row", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);
  const project = page.locator(".fb-sidebar .fb-side-link", { hasText: "Demo traction project" }).first();
  if (await project.count()) { await project.click(); await page.waitForTimeout(900); }
  const rows = page.locator(".fb-row");
  if (await rows.count() > 1) {
    await rows.nth(1).hover();
    await rows.nth(2).click();
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: `${out}/1440_${theme}_list.png` });
  const info = await page.evaluate(() => {
    const row = document.querySelector(".fb-row");
    const selected = document.querySelector('.fb-row[aria-selected="true"]');
    return {
      rowBg: row ? getComputedStyle(row).backgroundColor : null,
      rowBorder: row ? getComputedStyle(row).borderColor : null,
      selectedBg: selected ? getComputedStyle(selected).backgroundColor : null,
      rowCells: row ? [...row.children].map(c => Math.round(c.getBoundingClientRect().width)) : [],
      columns: [...(document.querySelector(".fb-columns")?.children ?? [])].map(c => Math.round(c.getBoundingClientRect().width)),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  console.log(theme, JSON.stringify(info));
  await ctx.close();
}
await browser.close();
console.log("done");
