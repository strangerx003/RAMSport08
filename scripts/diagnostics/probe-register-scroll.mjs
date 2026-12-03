import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    sessionStorage.setItem("ramsport-tab-session", "active");
  } catch {}
});
const page = await ctx.newPage();
await page.goto(base + "/data-register", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".register-table", { timeout: 30000 });
await page.waitForTimeout(900);

const before = await page.evaluate(() => {
  const wrap = document.querySelector(".register-table-wrap");
  return { overflowX: getComputedStyle(wrap).overflowX, scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth, doc: document.documentElement.scrollWidth };
});

// Pull the first column handle 240 px wider than the pane.
const handle = page.locator(".register-table thead th .table-column-resizer, .register-table thead th .col-resizer").first();
const box = await handle.boundingBox();
if (box) {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 240, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
}
await page.waitForTimeout(500);

const after = await page.evaluate(() => {
  const wrap = document.querySelector(".register-table-wrap");
  return {
    overflowX: getComputedStyle(wrap).overflowX,
    scrollWidth: wrap.scrollWidth,
    clientWidth: wrap.clientWidth,
    scrollable: wrap.scrollWidth > wrap.clientWidth,
    docOverflow: document.documentElement.scrollWidth - window.innerWidth,
  };
});
console.log(JSON.stringify({ before, after }));
await browser.close();
