import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function run(route, tableIndex, widthMode, delta) {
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
  await page.waitForTimeout(1600);
  await page.evaluate(({ index, mode }) => {
    const table = document.querySelectorAll("table")[index];
    table.style.width = mode;
    table.style.minWidth = "0";
  }, { index: tableIndex, mode: widthMode });
  await page.waitForTimeout(200);

  const before = await page.evaluate(index => {
    const table = document.querySelectorAll("table")[index];
    return { tableW: Math.round(table.getBoundingClientRect().width), heads: [...table.tHead.rows[0].cells].map(h => Math.round(h.getBoundingClientRect().width)) };
  }, tableIndex);

  const handles = await page.evaluate(index => {
    const table = document.querySelectorAll("table")[index];
    return [...table.tHead.rows[0].cells].map((h, i) => h.querySelector(".table-column-resizer,.col-resizer,.weibull-column-resizer,.fmeca-column-resizer") ? i : -1).filter(i => i >= 0);
  }, tableIndex);
  const target = handles.find(i => before.heads[i] >= 80) ?? handles[0];
  const box = await page.locator("table").nth(tableIndex).locator("thead tr").first().locator("th").nth(target).locator(".table-column-resizer,.col-resizer,.weibull-column-resizer,.fmeca-column-resizer").first().boundingBox();
  const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + delta, sy, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const after = await page.evaluate(index => {
    const table = document.querySelectorAll("table")[index];
    return { tableW: Math.round(table.getBoundingClientRect().width), heads: [...table.tHead.rows[0].cells].map(h => Math.round(h.getBoundingClientRect().width)) };
  }, tableIndex);
  const changed = after.heads.map((w, i) => ({ i, delta: w - before.heads[i] })).filter(d => Math.abs(d.delta) > 1);
  console.log(route, "t" + tableIndex, widthMode, delta, "target", target, "table", before.tableW, "->", after.tableW, "changed", JSON.stringify(changed));
  await ctx.close();
}

for (const mode of ["fit-content", "auto"]) {
  await run("/lcc-pm", 0, mode, -40);
  await run("/lcc-pm", 0, mode, 60);
  await run("/spare-parts", 0, mode, -40);
  await run("/weibull", 0, mode, -40);
  await run("/mil-std-217f", 0, mode, -40);
}
await browser.close();
