import { chromium } from "playwright-core";
const base = "http://localhost:3000";
const width = 768;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => { try { localStorage.setItem("ramsport-theme","dark"); sessionStorage.setItem("ramsport-tab-session","active"); document.cookie="ramsport-theme=dark; Path=/"; } catch {} });
const page = await ctx.newPage();
await page.goto(base + "/mil-std-217f", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1600);
const out = await page.evaluate(() => {
  const R = el => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), wrap: cs.flexWrap, ov: cs.overflowX, ws: cs.whiteSpace, minW: cs.minWidth }; };
  const tb = document.querySelector(".mil217f-toolbar");
  return {
    vw: innerWidth,
    wb: R(document.querySelector(".mil217f-workbench")),
    tb: R(tb),
    kids: [...tb.children].map(k => ({ cls: (k.className||"").toString().slice(0,40), ...R(k) })),
  };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
