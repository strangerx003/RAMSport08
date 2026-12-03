import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-header";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
await ctx.addInitScript(() => {
  try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {}
});
const page = await ctx.newPage();

for (const route of ["data-register", "fmeca", "weibull", "mil-std-217f", "lcc-pm", "lcc-cm", "spare-parts"]) {
  await page.goto(`${base}/${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".page-content", { timeout: 25000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector(".app-loading-shell"), null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(800);
  try {
    const info = await page.evaluate(() => {
      const table = document.querySelector("table");
      if (!table) return { noTable: true, url: location.pathname, text: document.body.innerText.slice(0, 120) };
      const ths = [...table.querySelectorAll("thead th")];
      return ths.slice(0, 14).map(th => {
        const thRect = th.getBoundingClientRect();
        const label = th.querySelector(".th-label");
        const btn = th.querySelector(".register-filter");
        const cs = getComputedStyle(th);
        return {
          text: th.textContent?.trim().slice(0, 28),
          thWidth: Math.round(thRect.width),
          padding: `${cs.paddingLeft}/${cs.paddingRight}`,
          label: label ? { left: Math.round(label.getBoundingClientRect().left), right: Math.round(label.getBoundingClientRect().right), text: (label.textContent ?? "").trim().slice(0, 20) } : null,
          btn: btn ? { left: Math.round(btn.getBoundingClientRect().left), right: Math.round(btn.getBoundingClientRect().right), cls: btn.className } : null,
        };
      });
    });
    console.log(route, JSON.stringify(info));
  } catch (error) {
    console.log(route, "EVALERR", error.message.split("\n")[0]);
  }
  await page.screenshot({ path: `${out}/${route}-head.png`, clip: { x: 0, y: 80, width: 1440, height: 300 }, animations: "disabled" }).catch(error => console.log(route, "SHOTERR", error.message.split("\n")[0]));
}

await browser.close();
