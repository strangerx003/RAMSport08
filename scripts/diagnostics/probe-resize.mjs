import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const route = process.argv[2] || "/data-register";
const width = Number(process.argv[3] || 1440);
const delta = Number(process.argv[4] || 80);
const wantedIndex = process.argv[5] === undefined ? null : Number(process.argv[5]);

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "dark");
    sessionStorage.setItem("ramsport-tab-session", "active");
    document.cookie = "ramsport-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
const page = await ctx.newPage();
await page.goto(base + route, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);

const info = await page.evaluate(() => {
  const table = document.querySelector("table");
  if (!table) return { error: "no table" };
  const heads = [...table.tHead.rows[0].cells];
  const cols = [...(table.querySelector("colgroup")?.children ?? [])];
  return {
    tableWidth: Math.round(table.getBoundingClientRect().width),
    wrapWidth: Math.round(table.parentElement.getBoundingClientRect().width),
    layout: getComputedStyle(table).tableLayout,
    tableCssWidth: getComputedStyle(table).width,
    minWidth: getComputedStyle(table).minWidth,
    heads: heads.map((h, i) => ({ i, label: (h.textContent || "").trim().slice(0, 14), w: Math.round(h.getBoundingClientRect().width), colW: cols[i]?.style.width || "" })),
    resizers: heads.map((h, i) => h.querySelector(".col-resizer,.table-column-resizer,.weibull-column-resizer,.fmeca-column-resizer") ? i : -1).filter(i => i >= 0),
  };
});
console.log("BEFORE", JSON.stringify(info, null, 1));

// Drag the third resizer 80px to the right.
const target = wantedIndex === null ? info.resizers[Math.min(2, info.resizers.length - 1)] : wantedIndex;
const handle = page.locator("table").first().locator("thead tr").first().locator("th").nth(target).locator(".col-resizer,.table-column-resizer,.weibull-column-resizer,.fmeca-column-resizer").first();
const box = await handle.boundingBox();
if (!box) { console.log("no handle box"); await browser.close(); process.exit(1); }
const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
await page.mouse.move(sx, sy);
await page.mouse.down();
await page.mouse.move(sx + delta, sy, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(300);

const after = await page.evaluate(() => {
  const table = document.querySelector("table");
  const heads = [...table.tHead.rows[0].cells];
  const cols = [...(table.querySelector("colgroup")?.children ?? [])];
  return {
    tableWidth: Math.round(table.getBoundingClientRect().width),
    heads: heads.map((h, i) => ({ i, w: Math.round(h.getBoundingClientRect().width), colW: cols[i]?.style.width || "" })),
  };
});
console.log("AFTER", JSON.stringify(after, null, 1));

const before = info.heads.map(h => h.w);
const changed = after.heads.map((h, i) => ({ i, delta: h.w - (before[i] ?? 0) })).filter(d => Math.abs(d.delta) > 1);
console.log("CHANGED", JSON.stringify(changed));
await browser.close();
