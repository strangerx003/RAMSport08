import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files";
mkdirSync(out, { recursive: true });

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

const shell = await page.evaluate(() => {
  const text = (selector) => document.querySelector(selector)?.textContent?.trim() ?? null;
  const cols = document.querySelector(".fb-columns");
  return {
    tabs: document.querySelectorAll(".fb-tabs, .fb-tab").length,
    storageQuota: document.querySelectorAll(".fb-storage, .fb-storage-bar").length,
    thisPc: [...document.querySelectorAll(".fb-side-title")].some(el => el.textContent?.trim() === "This PC"),
    sizeSummary: text(".fb-size-summary"),
    projectsHeading: text(".fb-side-projects .fb-side-title"),
    projectsEmpty: text(".fb-side-projects .fb-side-empty"),
    projectLinks: [...document.querySelectorAll(".fb-side-projects .fb-side-link span")].map(el => el.textContent?.trim()),
    columns: cols ? [...cols.children].map(c => ({ label: c.textContent?.trim(), width: Math.round(c.getBoundingClientRect().width) })) : [],
    address: text(".fb-address"),
    rowCount: document.querySelectorAll(".fb-row").length,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});

// Single click selects without opening; double-click opens a project folder.
let singleClickStayed = null;
let doubleClickOpened = null;
const firstRow = page.locator(".fb-row").first();
if (await firstRow.count()) {
  const before = await page.locator(".fb-crumb-current").first().textContent().catch(() => "");
  await firstRow.click();
  await page.waitForTimeout(500);
  const after = await page.locator(".fb-crumb-current").first().textContent().catch(() => "");
  singleClickStayed = before === after;
  const selected = await firstRow.getAttribute("aria-selected");
  doubleClickOpened = { before, afterSingle: after, selected };
  await firstRow.dblclick();
  await page.waitForTimeout(900);
  doubleClickOpened.afterDouble = await page.locator(".fb-crumb-current").first().textContent().catch(() => "");
  doubleClickOpened.sizeAfterOpen = await page.locator(".fb-size-summary").textContent().catch(() => null);
}

let selectionSize = null;
const fileRow = page.locator(".fb-row", { hasText: "Brake FMECA" }).first();
if (await fileRow.count()) {
  await fileRow.click();
  await page.waitForTimeout(400);
  selectionSize = await page.locator(".fb-size-summary").textContent().catch(() => null);
}

let subfolder = null;
const subfolderRow = page.locator(".fb-row", { hasText: "Safety case" }).first();
if (await subfolderRow.count()) {
  await subfolderRow.dblclick();
  await page.waitForTimeout(700);
  subfolder = {
    address: await page.locator(".fb-address").innerText().catch(() => null),
    sizeSummaryShown: await page.locator(".fb-size-summary").count(),
    emptyState: await page.locator(".fb-empty h3").first().textContent().catch(() => null),
  };
}

await page.screenshot({ path: `${out}/refine-1440.png`, animations: "disabled", caret: "hide" });
console.log(JSON.stringify({ shell, singleClickStayed, doubleClickOpened, selectionSize, subfolder }, null, 2));
await browser.close();
