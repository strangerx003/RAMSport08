/**
 * Ad-hoc layout probe.
 * Usage: node scripts/diagnostics/probe.mjs /route width "sel1,sel2,..."
 */
import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const route = process.argv[2] || "/dashboard";
const width = Number(process.argv[3] || 390);
const sels = (process.argv[4] || ".page-content").split(",").map(s => s.trim()).filter(Boolean);

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: width <= 600, hasTouch: width <= 900, deviceScaleFactor: 2, colorScheme: "light" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => { try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {} });
const page = await ctx.newPage();
await page.goto(base + route, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);

const data = await page.evaluate(list => {
  const R = el => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName, cls: (el.className || "").toString().slice(0, 60),
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      right: Math.round(r.right),
      scrollW: el.scrollWidth, clientW: el.clientWidth,
      cols: cs.gridTemplateColumns, rows: cs.gridTemplateRows,
      overflowX: cs.overflowX, minW: cs.minWidth, maxW: cs.maxWidth,
    };
  };
  return { inner: innerWidth, scroll: document.documentElement.scrollWidth - innerWidth, nodes: list.map(s => [s, R(document.querySelector(s))]) };
}, sels);
console.log(JSON.stringify(data, null, 1));
await browser.close();
