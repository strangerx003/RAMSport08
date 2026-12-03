import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    sessionStorage.setItem("ramsport-tab-session", "active");
    document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
const page = await ctx.newPage();
page.on("pageerror", error => console.log("PAGEERROR", error.message));
await page.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".fb-explorer", { timeout: 30000 });
await page.waitForTimeout(1200);

// 1. More actions: hover shows a Radix tooltip, click still opens the menu.
const more = page.locator(".fb-cmd-more");
await more.hover();
await page.waitForTimeout(900);
const tooltip = await page.evaluate(() => {
  const el = document.querySelector('[data-slot="tooltip-content"]');
  return el ? el.textContent : null;
});
await page.screenshot({ path: `${out}/fix-more-hover.png` });
await more.click();
await page.waitForTimeout(500);
const menuOpen = await page.evaluate(() => Boolean(document.querySelector('[data-slot="dropdown-menu-content"], [role="menu"]')));
await page.screenshot({ path: `${out}/fix-more-menu.png` });
await page.keyboard.press("Escape");

// 2. A status-bar view control has a tooltip.
await page.locator('.fb-status-view[aria-label="Details view"]').hover();
await page.waitForTimeout(800);
const closeTip = await page.evaluate(() => {
  const el = document.querySelector('[data-slot="tooltip-content"]');
  return el ? el.textContent : null;
});

// 3. Space toggles the focused row checkbox (when rows exist).
const rowCount = await page.locator(".fb-row").count();
let spaceChecked = null;
if (rowCount > 0) {
  const firstRow = page.locator(".fb-row").first();
  await firstRow.focus();
  await page.keyboard.press(" ");
  await page.waitForTimeout(300);
  spaceChecked = await page.evaluate(() => Boolean(document.querySelector(".fb-row.checked")));
}

console.log(JSON.stringify({ tooltip, menuOpen, closeTip, rowCount, spaceChecked }));
await browser.close();
