import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const outDir = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-audit";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: "dark" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => { try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {} });
const page = await ctx.newPage();
await page.goto(base + "/mil-std-217f", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".mil217f-workbench", { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1500);

const data = await page.evaluate(() => {
  const R = sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      sel, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      right: Math.round(r.right), bottom: Math.round(r.bottom),
      scrollW: el.scrollWidth, clientW: el.clientWidth, scrollH: el.scrollHeight, clientH: el.clientHeight,
      pos: cs.position, display: cs.display, overflowX: cs.overflowX, overflowY: cs.overflowY,
      gridCols: cs.gridTemplateColumns, gridRows: cs.gridTemplateRows, z: cs.zIndex,
    };
  };
  const sels = [
    ".app-layout", ".main-area", ".page-content", ".mil217f-workbench", ".mil217f-toolbar",
    ".mil217f-layout", ".mil217f-parts-panel", ".mil217f-panel-head", ".mil217f-main",
    ".mil217f-result-grid", ".mil217f-summary",
  ];
  const out = sels.map(R);
  const toolbarKids = [...document.querySelectorAll(".mil217f-toolbar > *")].map(el => {
    const r = el.getBoundingClientRect();
    return { cls: (el.className || el.tagName).toString().slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) };
  });
  return { out, toolbarKids, docScroll: document.documentElement.scrollWidth, innerW: innerWidth, innerH: innerHeight };
});
console.log(JSON.stringify(data, null, 1));

await page.screenshot({ path: outDir + "/probe-mil217f-viewport.png" });
await page.evaluate(() => window.scrollTo(0, 0));
await browser.close();
