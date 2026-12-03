import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const routes = ["/data-register", "/weibull", "/mil-std-217f", "/fmeca", "/lcc-pm", "/lcc-cm", "/spare-parts", "/files"];
const directions = [60, -40];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const findings = [];

async function inspect(route, tableIndex, delta) {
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
  await page.goto(base + route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  const meta = await page.evaluate(index => {
    const table = document.querySelectorAll("table")[index];
    if (!table) return null;
    const heads = [...table.tHead.rows[0].cells];
    const cols = [...(table.querySelector(":scope > colgroup")?.children ?? [])];
    const handles = heads.map((h, i) => h.querySelector(".table-column-resizer,.col-resizer,.weibull-column-resizer,.fmeca-column-resizer") ? i : -1).filter(i => i >= 0);
    return {
      heads: heads.map((h, i) => ({ i, text: (h.textContent || "").trim().slice(0, 16), w: Math.round(h.getBoundingClientRect().width), filler: !cols[i]?.style.width })),
      handles,
    };
  }, tableIndex);
  if (!meta) { await ctx.close(); return null; }
  const candidates = meta.handles.filter(i => meta.heads[i].w >= 80);
  if (!candidates.length) { await ctx.close(); return { route, tableIndex, skipped: "no wide handle" }; }
  let target = -1, handle = null, box = null;
  for (const candidate of candidates) {
    const locator = page.locator("table").nth(tableIndex).locator("thead tr").first().locator("th").nth(candidate).locator(".table-column-resizer,.col-resizer,.weibull-column-resizer,.fmeca-column-resizer").first();
    const candidateBox = await locator.boundingBox();
    if (candidateBox && candidateBox.x > 4 && candidateBox.x < 1430 && candidateBox.y > 0 && candidateBox.y < 890) {
      target = candidate; handle = locator; box = candidateBox; break;
    }
  }
  if (!handle || !box) { await ctx.close(); return { route, tableIndex, skipped: "no visible handle" }; }
  const before = meta.heads.map(h => h.w);

  const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + delta, sy, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);

  const after = await page.evaluate(index => {
    const table = document.querySelectorAll("table")[index];
    return [...table.tHead.rows[0].cells].map(h => Math.round(h.getBoundingClientRect().width));
  }, tableIndex);

  const changed = after.map((w, i) => ({ i, delta: w - (before[i] ?? 0) })).filter(d => Math.abs(d.delta) > 1);
  const offenders = changed.filter(d => d.i !== target && !meta.heads[d.i]?.filler);
  const targetChange = changed.find(d => d.i === target)?.delta ?? 0;
  await ctx.close();
  return { route, tableIndex, target, delta, targetChange, changed, offenders, filler: meta.heads.filter(h => h.filler).map(h => h.i) };
}

for (const route of routes) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("ramsport-theme", "dark");
      sessionStorage.setItem("ramsport-tab-session", "active");
      document.cookie = "ramsport-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  });
  await page.goto(base + route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1400);
  const count = await page.locator("table").count();
  await ctx.close();
  for (let t = 0; t < Math.min(count, 5); t += 1) {
    for (const delta of directions) {
      const result = await inspect(route, t, delta);
      if (!result) continue;
      if (result.skipped) { console.log(`${route} table ${t} ${delta > 0 ? "+" : ""}${delta}: skip (${result.skipped})`); continue; }
      const ok = result.offenders.length === 0 && result.targetChange !== 0;
      console.log(`${route} table ${t} ${delta > 0 ? "+" : ""}${delta}: ${ok ? "OK" : "CHECK"} target ${result.target} moved ${result.targetChange}px; changed ${JSON.stringify(result.changed)}; filler ${JSON.stringify(result.filler)}`);
      if (!ok) findings.push(result);
    }
  }
}

console.log("FINDINGS", findings.length);
if (findings.length) console.log(JSON.stringify(findings, null, 1));
await browser.close();
