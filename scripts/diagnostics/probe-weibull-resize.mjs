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
page.on("console", msg => console.log("CONSOLE", msg.type(), msg.text()));
page.on("pageerror", err => console.log("PAGEERROR", err.message));
await page.goto(base + "/weibull", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);

const before = await page.evaluate(() => {
  const table = document.querySelector(".weibull-material-table");
  const heads = [...table.tHead.rows[0].cells];
  return heads.map((h, i) => ({
    i,
    text: (h.textContent || "").trim().slice(0, 12),
    w: Math.round(h.getBoundingClientRect().width),
    custom: h.querySelectorAll(".weibull-column-resizer").length,
    generic: h.querySelectorAll(".table-column-resizer").length,
  }));
});
console.log("BEFORE", JSON.stringify(before));

const handle = page.locator(".weibull-material-table thead tr").first().locator("th").nth(2).locator(".weibull-column-resizer").first();
const box = await handle.boundingBox();
console.log("BOX", JSON.stringify(box));
if (box) {
  const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 80, sy, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
}
const after = await page.evaluate(() => {
  const table = document.querySelector(".weibull-material-table");
  const heads = [...table.tHead.rows[0].cells];
  const cols = [...table.querySelector("colgroup").children];
  return heads.map((h, i) => ({ i, w: Math.round(h.getBoundingClientRect().width), col: cols[i]?.style.width || "" }));
});
console.log("AFTER", JSON.stringify(after));
await browser.close();
