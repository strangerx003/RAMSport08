import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-header";
const browser = await chromium.launch({ channel: "chrome", headless: true });

for (const cfg of [
  { name: "390-light", width: 390, height: 844, dark: false },
  { name: "1440-dark", width: 1440, height: 900, dark: true },
]) {
  const ctx = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: cfg.width < 500 ? 2 : 1 });
  await ctx.addInitScript(([dark]) => {
    try {
      localStorage.setItem("ramsport-theme", dark ? "dark" : "light");
      document.cookie = `ramsport-theme=${dark ? "dark" : "light"}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {}
  }, [cfg.dark]);
  await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("ramsport-tab-session", "active"); } catch {} });
  const page = await ctx.newPage();
  await page.goto(base + "/data-register", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".page-content", { timeout: 25000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector(".app-loading-shell"), null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(900);
  const metrics = await page.evaluate(() => {
    const ths = [...document.querySelectorAll(".register-table thead th")];
    return ths.slice(0, 9).map(th => {
      const label = th.querySelector(".th-label");
      const btn = th.querySelector(".register-filter");
      const lr = label ? label.getBoundingClientRect() : null;
      const br = btn ? btn.getBoundingClientRect() : null;
      const tr = th.getBoundingClientRect();
      return {
        text: (label?.textContent ?? th.textContent ?? "").trim().slice(0, 18),
        gap: lr && br ? Math.round(br.left - lr.right) : null,
        btnInside: br ? br.right <= tr.right - 1 : null,
        th: [Math.round(tr.left), Math.round(tr.right)],
        btn: br ? [Math.round(br.left), Math.round(br.right)] : null,
      };
    });
  });
  console.log(cfg.name, JSON.stringify(metrics));
  await page.screenshot({ path: `${out}/data-register-${cfg.name}.png`, clip: { x: 0, y: 0, width: cfg.width, height: Math.min(cfg.height, 500) }, animations: "disabled" }).catch(e => console.log("SHOTERR", e.message.split("\n")[0]));
  await ctx.close();
}

await browser.close();
