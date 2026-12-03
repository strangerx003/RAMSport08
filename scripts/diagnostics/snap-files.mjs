import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const [width, height] of [[1440, 900], [1024, 800], [390, 844]]) {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme });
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
    await page.waitForSelector(".file-manager", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${width}_${theme}_files.png` });
    if (width === 1440) {
      const metrics = await page.evaluate(() => {
        const shell = document.querySelector(".file-manager");
        const toolbar = document.querySelector(".fb-toolbar");
        const body = document.querySelector(".fb-body");
        const main = document.querySelector(".fb-main");
        const row = document.querySelector(".fb-row");
        const cols = document.querySelector(".fb-columns");
        return {
          shell: shell?.getBoundingClientRect().toJSON(),
          toolbar: toolbar?.getBoundingClientRect().toJSON(),
          body: body?.getBoundingClientRect().toJSON(),
          main: main?.getBoundingClientRect().toJSON(),
          row: row?.getBoundingClientRect().toJSON(),
          columns: cols?.getBoundingClientRect().toJSON(),
          rowCells: row ? [...row.children].map(c => Math.round(c.getBoundingClientRect().width)) : [],
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      console.log(theme, JSON.stringify(metrics));
    }
    await ctx.close();
  }
}
await browser.close();
console.log("files snaps written to", out);
