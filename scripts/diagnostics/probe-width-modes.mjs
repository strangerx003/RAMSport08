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
await page.goto(base + "/lcc-pm", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);

async function measure(label) {
  const info = await page.evaluate(() => {
    const table = document.querySelector("table");
    const heads = [...table.tHead.rows[0].cells];
    return {
      inline: { width: table.style.width, minWidth: table.style.minWidth },
      tableW: Math.round(table.getBoundingClientRect().width),
      wrapW: Math.round(table.parentElement.getBoundingClientRect().width),
      heads: heads.map(h => Math.round(h.getBoundingClientRect().width)),
      cols: [...table.querySelector("colgroup").children].map(c => c.style.width),
    };
  });
  console.log(label, JSON.stringify(info));
}

await measure("BEFORE");

for (const width of ["auto", "fit-content", "max-content"]) {
  await page.evaluate(w => {
    const table = document.querySelector("table");
    table.style.width = w;
    table.style.minWidth = "0";
  }, width);
  await page.waitForTimeout(150);
  await measure("WIDTH " + width);
}

// Try a fixed pixel width equal to the sum of col styles.
const sum = await page.evaluate(() => [...document.querySelector("table").querySelector("colgroup").children].reduce((n, c) => n + parseFloat(c.style.width || "0"), 0));
await page.evaluate(s => {
  const table = document.querySelector("table");
  table.style.width = s + "px";
  table.style.minWidth = "0";
}, sum);
await page.waitForTimeout(150);
await measure("WIDTH sum=" + sum);

// Drag P/N left 40 with pixel width.
const box = await page.locator("table").first().locator("thead tr").first().locator("th").nth(1).locator(".table-column-resizer").first().boundingBox();
const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
await page.mouse.move(sx, sy);
await page.mouse.down();
await page.mouse.move(sx - 40, sy, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(300);
await measure("AFTER -40");

await browser.close();
