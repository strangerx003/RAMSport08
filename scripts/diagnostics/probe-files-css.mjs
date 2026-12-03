import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    sessionStorage.setItem("ramsport-tab-session", "active");
    document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
const page = await ctx.newPage();
await page.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1600);
const info = await page.evaluate(() => {
  const bar = document.querySelector(".fb-commandbar");
  const first = bar?.querySelector("button");
  const span = first?.querySelector("span");
  return {
    bar: bar ? { display: getComputedStyle(bar).display, justifyContent: getComputedStyle(bar).justifyContent, width: bar.getBoundingClientRect().width, gap: getComputedStyle(bar).gap } : null,
    first: first ? { text: first.textContent, rect: first.getBoundingClientRect().toJSON() } : null,
    span: span ? { display: getComputedStyle(span).display, text: span.textContent } : null,
    toolbar: document.querySelector(".fb-toolbar")?.getBoundingClientRect().toJSON(),
    container: getComputedStyle(document.querySelector(".fb-toolbar")).containerType,
    media1040: window.matchMedia("(max-width:1040px)").matches,
    media900: window.matchMedia("(max-width:900px)").matches,
  };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
