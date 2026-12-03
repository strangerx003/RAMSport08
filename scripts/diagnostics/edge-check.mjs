import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const route = process.argv[2] || "/weibull";
const width = Number(process.argv[3] || 390);
const theme = process.argv[4] || "dark";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: theme });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(t => {
  try { localStorage.setItem("ramsport-theme", t); sessionStorage.setItem("ramsport-tab-session", "active"); } catch {}
}, theme);
const page = await ctx.newPage();
await page.goto(base + route, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);

const info = await page.evaluate(() => {
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right) }; };
  const sheet = document.querySelector(".weibull-material-sheet");
  const view = document.querySelector(".weibull-material-view");
  const scroll = document.querySelector(".weibull-material-scroll");
  const table = document.querySelector(".weibull-material-table");
  const vw = innerWidth;
  const probeY = table ? Math.round(table.getBoundingClientRect().y + 60) : 300;
  const atRight = document.elementFromPoint(vw - 4, probeY);
  const atSheetEdge = sheet ? document.elementFromPoint(Math.round(sheet.getBoundingClientRect().right) - 3, probeY) : null;
  return {
    vw,
    docScroll: document.documentElement.scrollWidth,
    view: r(view), sheet: r(sheet), scroll: r(scroll), table: r(table),
    atRight: atRight ? atRight.className || atRight.tagName : null,
    atSheetEdge: atSheetEdge ? atSheetEdge.className || atSheetEdge.tagName : null,
  };
});
console.log(JSON.stringify(info, null, 1));
await page.screenshot({ path: "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/edge.png" });
await browser.close();
