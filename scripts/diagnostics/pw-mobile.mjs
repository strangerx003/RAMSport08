import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://127.0.0.1:3000";
const outDir = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/pw-shots";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  colorScheme: "dark",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });

const login = await context.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
console.log("login status:", login.status());
await context.addInitScript(() => { try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {} });

await page.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".page-content", { timeout: 15000 }).catch(() => {});
if (!(await page.$(".page-content"))) {
  console.log("NO CONTENT. url:", page.url());
  console.log("body:", (await page.evaluate(() => document.body.innerText)).slice(0, 300));
  console.log("shell:", Boolean(await page.$(".app-loading-shell")));
  console.log("errors:", errors.slice(0, 10));
  await browser.close();
  process.exit(1);
}
console.log("rendered:", page.url());

const PROBE = () => {
  const R = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) }; };
  const inter = (a, b) => { if (!a || !b) return 0; const w = Math.min(a.right, b.right) - Math.max(a.x, b.x); const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h : 0; };
  const h = document.querySelector(".page-header");
  const parts = h ? [...h.children].map(c => ({ cls: (c.className || "").toString().split(" ")[0] || c.tagName, box: R(c) })) : [];
  const overlaps = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = inter(parts[i].box, parts[j].box); if (a > 60) overlaps.push([parts[i].cls, parts[j].cls, Math.round(a)]); }
  const tb = document.querySelector(".topbar");
  const tparts = tb ? [...tb.children].map(c => ({ cls: (c.className || "").toString().split(" ")[0] || c.tagName, box: R(c) })) : [];
  const tover = [];
  for (let i = 0; i < tparts.length; i++) for (let j = i + 1; j < tparts.length; j++) { const a = inter(tparts[i].box, tparts[j].box); if (a > 60) tover.push([tparts[i].cls, tparts[j].cls, Math.round(a)]); }
  const kp = document.querySelector(".header-kpis");
  const wide = [];
  for (const el of document.querySelectorAll(".page-content *, .page-header *, .topbar *")) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 20 || r.height < 8) continue;
    if (r.right > innerWidth + 1 && cs.position !== "fixed") {
      const cls = (el.className || "").toString().trim().split(/\s+/).slice(0, 2).join(".");
      wide.push({ tag: el.tagName, cls, right: Math.round(r.right), w: Math.round(r.width), text: (el.textContent || "").trim().slice(0, 26) });
    }
  }
  const smallControls = [];
  for (const el of document.querySelectorAll("button, a, input, select")) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.height < 32 && r.width > 12) smallControls.push({ tag: el.tagName, cls: (el.className || "").toString().split(" ")[0], h: Math.round(r.height), text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 20) });
  }
  return {
    vw: innerWidth,
    sidebar: R(document.querySelector(".sidebar")),
    main: R(document.querySelector(".main-area")),
    topbar: R(tb),
    topbarOverlap: tover,
    header: R(h),
    headerOverlap: overlaps,
    kpis: kp ? { ...R(kp), sw: kp.scrollWidth, cw: kp.clientWidth } : null,
    actions: R(document.querySelector(".page-actions")),
    content: R(document.querySelector(".page-content")),
    docOverflow: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelector(".page-header h1") ? R(document.querySelector(".page-header h1")) : null,
    wide: wide.slice(0, 12),
    smallControls: smallControls.slice(0, 10),
  };
};

const routes = ["/dashboard", "/data-register", "/rbd", "/fta", "/weibull", "/mil-std-217f", "/fmeca", "/lcc-pm", "/lcc-cm", "/spare-parts", "/rcil", "/admin", "/profile"];
const rows = [];
for (const route of routes) {
  await page.goto(base + route, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".page-content", { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector(".app-loading-shell"), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(900);
  const data = await page.evaluate(PROBE);
  rows.push({ route, ...data });
  await page.screenshot({ path: outDir + "/" + route.replace(/\//g, "_") + ".png", fullPage: true });
}
for (const r of rows) {
  console.log(`${r.route.padEnd(15)} vw=${r.vw} side=${r.sidebar?.w ?? "-"} mainX=${r.main?.x ?? "-"} mainW=${r.main?.w ?? "-"} hdr=${r.header?.h ?? "-"} kpi=${r.kpis?.sw ?? "-"}/${r.kpis?.cw ?? "-"} ovf=${r.docOverflow} overlap=${r.headerOverlap.length} wide=${r.wide.length} small=${r.smallControls.length}`);
  for (const o of r.headerOverlap) console.log("   overlap", o.join(" ~ "));
  for (const w of r.wide) console.log(`   wide ${w.tag}.${w.cls} right=${w.right} w=${w.w} "${w.text}"`);
}
console.log("\nconsole errors:", errors.slice(0, 10));
await browser.close();
