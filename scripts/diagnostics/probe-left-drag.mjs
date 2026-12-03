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
page.on("console", msg => console.log("CONSOLE", msg.text()));
await page.goto(base + "/lcc-pm", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);

const info = await page.evaluate(() => {
  const table = document.querySelector("table");
  const th = table.tHead.rows[0].cells[1];
  const handle = th.querySelector(".table-column-resizer");
  const cols = [...table.querySelector("colgroup").children];
  return {
    thW: Math.round(th.getBoundingClientRect().width),
    colW: cols[1]?.style.width,
    handleRect: handle ? handle.getBoundingClientRect().toJSON() : null,
  };
});
console.log("INFO", JSON.stringify(info));

await page.evaluate(() => {
  const table = document.querySelector("table");
  const th = table.tHead.rows[0].cells[1];
  const handle = th.querySelector(".table-column-resizer");
  handle.addEventListener("pointerdown", e => console.log("PD", e.clientX, e.pointerId, e.target.className));
  handle.addEventListener("pointermove", e => console.log("PM", e.clientX));
  window.addEventListener("pointerup", e => console.log("PU", e.clientX));
  table.addEventListener("pointerdown", e => console.log("TABLE-PD", e.clientX, e.target.tagName, e.target.className), true);
});

const box = await page.locator("table").first().locator("thead tr").first().locator("th").nth(1).locator(".table-column-resizer").first().boundingBox();
console.log("BOX", JSON.stringify(box));
const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
await page.mouse.move(sx, sy);
await page.mouse.down();
for (let step = 1; step <= 4; step += 1) {
  await page.mouse.move(sx - step * 10, sy);
  const w = await page.evaluate(() => document.querySelector("table").querySelector("colgroup").children[1].style.width);
  console.log("STEP", -step * 10, "colW", w);
}
await page.mouse.up();
await page.waitForTimeout(300);
const after = await page.evaluate(() => ({
  thW: Math.round(document.querySelector("table").tHead.rows[0].cells[1].getBoundingClientRect().width),
  colW: document.querySelector("table").querySelector("colgroup").children[1].style.width,
}));
console.log("AFTER", JSON.stringify(after));
await browser.close();
