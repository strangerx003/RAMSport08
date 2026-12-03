/**
 * RAMSport responsive audit.
 *
 * Drives headless Chrome through every workspace route at phone, tablet and
 * desktop widths, then reports the layout faults a user would actually feel:
 * document-level horizontal scroll, clipped or overlapping header/toolbar
 * items, KPI strips that scroll internally, undersized tap targets and the
 * first paint skeleton.
 *
 * Usage: node scripts/diagnostics/ramsport-audit.mjs [baseUrl]
 */
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const outDir = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-audit";
mkdirSync(outDir, { recursive: true });

const routes = [
  "/dashboard",
  "/data-register",
  "/rbd",
  "/fta",
  "/weibull",
  "/mil-std-217f",
  "/fmeca",
  "/lcc-pm",
  "/lcc-cm",
  "/spare-parts",
  "/rcil",
  "/scil",
  "/admin",
  "/profile",
];

const viewports = [
  { name: "phone-360", width: 360, height: 780, mobile: true },
  { name: "phone-390", width: 390, height: 844, mobile: true },
  { name: "phone-430", width: 430, height: 932, mobile: true },
  { name: "tablet-768", width: 768, height: 1024, mobile: false },
  { name: "desktop-1024", width: 1024, height: 768, mobile: false },
  { name: "desktop-1440", width: 1440, height: 900, mobile: false },
];

const PROBE = () => {
  const round = n => Math.round(n);
  const R = el => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: round(r.x), y: round(r.y), w: round(r.width), h: round(r.height), right: round(r.right), bottom: round(r.bottom) };
  };
  const overlapArea = (a, b) => {
    if (!a || !b) return 0;
    const w = Math.min(a.right, b.right) - Math.max(a.x, b.x);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  };
  const label = el => {
    if (!el) return "";
    const cls = (el.className || "").toString().trim().split(/\s+/).slice(0, 2).join(".");
    return cls || el.tagName.toLowerCase();
  };
  const visible = el => {
    const cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) !== 0;
  };

  // Header + toolbar child collisions.
  const groupOverlaps = rootSel => {
    const root = document.querySelector(rootSel);
    if (!root) return { box: null, parts: [], overlaps: [] };
    const parts = [...root.children].filter(visible).map(c => ({ name: label(c), box: R(c) }));
    const overlaps = [];
    for (let i = 0; i < parts.length; i++) {
      for (let j = i + 1; j < parts.length; j++) {
        const area = overlapArea(parts[i].box, parts[j].box);
        if (area > 80) overlaps.push({ a: parts[i].name, b: parts[j].name, area: round(area) });
      }
    }
    return { box: R(root), parts, overlaps };
  };

  // Elements painted past the right edge of the viewport fall into three
  // groups: inside a pane the user can swipe (tables, diagram canvas) — fine;
  // inside a hidden/clipped card — unreachable, a real fault; or with no
  // clipping ancestor at all — painted over the page.
  const paneScroller = el => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const ox = getComputedStyle(node).overflowX;
      if (ox === "auto" || ox === "scroll") return node;
    }
    return null;
  };
  const clipAncestor = el => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      const ox = getComputedStyle(node).overflowX;
      if (ox === "hidden" || ox === "clip") return node;
    }
    return null;
  };
  const wide = [];
  const clipped = [];
  for (const el of document.querySelectorAll(".page-content *, .page-header *, .topbar *, .sidebar *")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 10) continue;
    if (getComputedStyle(el).position === "fixed") continue;
    // Diagram canvases are panned with the Pan tool rather than scrolled, so a
    // canvas wider than the phone is expected.
    if (el.closest(".workbench-canvas-wrap, .workbench-canvas")) continue;
    if (r.right > innerWidth + 1) {
      const entry = { tag: el.tagName, cls: label(el), right: round(r.right), w: round(r.width), text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 28) };
      if (paneScroller(el)) continue;              // intentionally swipeable pane
      const clip = clipAncestor(el);
      if (clip) clipped.push({ ...entry, via: label(clip) });
      else wide.push(entry);
    }
  }

  // Tap targets that are too small to hit comfortably on a phone.
  const small = [];
  if (innerWidth <= 480) {
    for (const el of document.querySelectorAll("button, a, input, select, [role=button]")) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.height < 30 && r.width > 14 && !el.closest("td,th")) {
        if (el.tagName === "INPUT" && /^(range|checkbox|radio)$/.test(el.type)) continue;
        small.push({ tag: el.tagName, cls: label(el), h: round(r.height), w: round(r.width), text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 20) });
      }
    }
  }

  const kp = document.querySelector(".header-kpis");
  const toc = [...document.querySelectorAll(".page-content")].map(el => ({ sw: el.scrollWidth, cw: el.clientWidth }));

  return {
    vw: innerWidth,
    docScroll: document.documentElement.scrollWidth,
    docOverflow: document.documentElement.scrollWidth - innerWidth,
    bodyOverflow: document.body.scrollWidth - innerWidth,
    sidebar: R(document.querySelector(".sidebar")),
    main: R(document.querySelector(".main-area")),
    topbar: groupOverlaps(".topbar"),
    header: groupOverlaps(".page-header"),
    actions: R(document.querySelector(".page-actions")),
    content: R(document.querySelector(".page-content")),
    kpis: kp ? { ...R(kp), sw: kp.scrollWidth, cw: kp.clientWidth, overflow: kp.scrollWidth - kp.clientWidth } : null,
    h1: document.querySelector(".page-header h1") ? R(document.querySelector(".page-header h1")) : null,
    wide: wide.slice(0, 14),
    clipped: clipped.slice(0, 20),
    small: small.slice(0, 12),
    toc,
  };
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
let failures = 0;

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    deviceScaleFactor: vp.mobile ? 2 : 1,
    colorScheme: "dark",
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("ramsport-theme", "dark");
      document.cookie = "ramsport-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  });
  const login = await context.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  if (!login.ok()) throw new Error("login failed: " + login.status());
  await context.addInitScript(() => {
    try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {}
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !m.text().includes("HMR")) errors.push("console: " + m.text().slice(0, 160)); });

  for (const route of routes) {
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".page-content", { timeout: 25000 }).catch(() => {});
    await page.waitForFunction(() => !document.querySelector(".app-loading-shell"), null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(700);
    const data = await page.evaluate(PROBE);
    const row = { viewport: vp.name, vw: vp.width, route, ...data, errors: [...errors] };
    results.push(row);

    const problems = [];
    if (data.docOverflow > 0) problems.push(`doc overflow +${data.docOverflow}px`);
    if (data.header.overlaps.length) problems.push(`header overlaps ${data.header.overlaps.length}`);
    if (data.topbar.overlaps.length) problems.push(`topbar overlaps ${data.topbar.overlaps.length}`);
    if (data.wide.length) problems.push(`${data.wide.length} element(s) past right edge`);
    if (data.clipped.length) problems.push(`${data.clipped.length} element(s) clipped by a hidden pane`);
    if (data.small.length) problems.push(`${data.small.length} small tap target(s)`);
    if (data.kpis && data.kpis.overflow > 2) problems.push(`KPI strip scrolls ${data.kpis.overflow}px`);
    if (problems.length) {
      failures++;
      console.log(`✗ ${vp.name.padEnd(12)} ${route.padEnd(14)} ${problems.join(", ")}`);
      for (const o of data.header.overlaps) console.log(`     header: ${o.a} ~ ${o.b} (${o.area}px²)`);
      for (const o of data.topbar.overlaps) console.log(`     topbar: ${o.a} ~ ${o.b} (${o.area}px²)`);
      for (const w of data.wide.slice(0, 5)) console.log(`     wide: ${w.tag}.${w.cls} right=${w.right} w=${w.w} "${w.text}"`);
      for (const c of data.clipped.slice(0, 5)) console.log(`     clipped: ${c.tag}.${c.cls} right=${c.right} via ${c.via} "${c.text}"`);
      for (const s of data.small.slice(0, 5)) console.log(`     small: ${s.tag}.${s.cls} ${s.w}×${s.h} "${s.text}"`);
      if (vp.mobile) await page.screenshot({ path: `${outDir}/${vp.name}${route.replace(/\//g, "_")}.png`, fullPage: true });
    }
  }

  if (vp.mobile) {
    // Landing page and first-paint skeleton are their own layouts.
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${outDir}/${vp.name}_landing.png`, fullPage: true });
    const landing = await page.evaluate(() => {
      const h = document.querySelector(".nova-hero h1");
      const r = h ? h.getBoundingClientRect() : null;
      return {
        available: innerWidth,
        h1Text: h ? h.innerText.replace(/\n/g, " | ") : null,
        h1: r ? { x: Math.round(r.x), w: Math.round(r.width), right: Math.round(r.right) } : null,
        overflow: document.documentElement.scrollWidth - innerWidth,
        lines: h ? Math.round(r.height / parseFloat(getComputedStyle(h).lineHeight || "1")) : null,
      };
    });
    console.log(`landing ${vp.name}:`, JSON.stringify(landing));
    if (landing.overflow > 0) { failures++; console.log(`✗ landing ${vp.name} overflow +${landing.overflow}px`); }

    await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${outDir}/${vp.name}_login.png`, fullPage: true });
    const loginOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (loginOverflow > 0) { failures++; console.log(`✗ login ${vp.name} overflow +${loginOverflow}px`); }
  }

  await context.close();
}

writeFileSync(outDir + "/rows.json", JSON.stringify(results, null, 2));
console.log(`\n${results.length} route/viewport checks, ${failures} with findings.`);
console.log("screenshots + rows.json:", outDir);
await browser.close();
process.exit(failures ? 2 : 0);
