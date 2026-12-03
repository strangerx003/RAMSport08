import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: theme });
  await ctx.addInitScript(t => {
    try {
      localStorage.setItem("ramsport-theme", t);
      document.cookie = "ramsport-theme=" + t + "; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch {}
  }, theme);
  const page = await ctx.newPage();
  await page.goto(base + "/login", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  await page.fill('input[autocomplete="username"]', "user");
  await page.fill('input[autocomplete="current-password"]', "wrong-password");
  await page.click('button[type="submit"]');
  await page.waitForSelector("[data-sonner-toast]", { timeout: 15000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/toast_${theme}.png` });
  const info = await page.evaluate(() => {
    const toast = document.querySelector("[data-sonner-toast]");
    return toast ? {
      type: toast.getAttribute("data-type"),
      text: toast.textContent,
      buttons: toast.querySelectorAll("button").length,
      width: Math.round(toast.getBoundingClientRect().width),
    } : null;
  });
  console.log(theme, JSON.stringify(info));
  await ctx.close();
}
await browser.close();
console.log("done");
