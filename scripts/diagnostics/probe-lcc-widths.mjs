import { chromium } from "playwright-core";

const base = "http://localhost:3000";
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
const page = await ctx.newPage();
await page.goto(base + "/lcc-pm", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);
const info = await page.evaluate(() => {
  const table = document.querySelector("table");
  const th = table.tHead.rows[0].cells[1];
  const cs = getComputedStyle(table);
  const ts = getComputedStyle(th);
  return {
    inline: { width: table.style.width, minWidth: table.style.minWidth },
    computed: { width: cs.width, minWidth: cs.minWidth, maxWidth: cs.maxWidth, tableLayout: cs.tableLayout },
    rect: Math.round(table.getBoundingClientRect().width),
    th: { width: ts.width, minWidth: ts.minWidth, maxWidth: ts.maxWidth, rect: Math.round(th.getBoundingClientRect().width) },
    cols: [...table.querySelector("colgroup").children].map(c => ({ w: c.style.width, rect: Math.round(c.getBoundingClientRect().width) })),
    wrap: Math.round(table.parentElement.getBoundingClientRect().width),
  };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
