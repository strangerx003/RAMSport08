import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-header";

const routes = ["data-register", "fmeca", "weibull", "mil-std-217f", "lcc-pm", "lcc-cm", "spare-parts", "dashboard"];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
    sessionStorage.setItem("ramsport-tab-session", "active");
  } catch {}
});
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });
const page = await ctx.newPage();

for (const route of routes) {
  await page.goto(`${base}/${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".page-content", { timeout: 30000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector(".app-loading-shell"), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(900);

  const report = await page.evaluate(() => {
    const describe = (th) => {
      const thRect = th.getBoundingClientRect();
      const buttons = [...th.querySelectorAll("button")].filter(btn => {
        const cs = getComputedStyle(btn);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
        if (/resizer|resize-handle/i.test(btn.className)) return false;
        return btn.getBoundingClientRect().width > 0;
      });
      // Label = the element or text node that carries the visible column name.
      let labelRect = null;
      const labelEl = th.querySelector(".th-label");
      if (labelEl) {
        labelRect = labelEl.getBoundingClientRect();
      } else {
        const range = document.createRange();
        let best = null;
        const walker = document.createTreeWalker(th, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const text = node.textContent?.trim();
          if (!text) continue;
          range.selectNodeContents(node);
          const r = range.getBoundingClientRect();
          if (r.width > 0 && (!best || r.width > best.width)) best = r;
        }
        if (best) labelRect = best;
      }
      const btn = buttons[0] ?? null;
      const btnRect = btn ? btn.getBoundingClientRect() : null;
      return {
        label: (labelEl?.textContent ?? th.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 24),
        th: [Math.round(thRect.left), Math.round(thRect.right)],
        labelRight: labelRect ? Math.round(labelRect.right) : null,
        btn: btnRect
          ? {
              left: Math.round(btnRect.left),
              right: Math.round(btnRect.right),
              gap: labelRect ? Math.round(btnRect.left - labelRect.right) : null,
              toRightEdge: Math.round(thRect.right - btnRect.right),
              cls: btn.className,
            }
          : null,
      };
    };

    const tables = [...document.querySelectorAll("table")].map((table, i) => {
      const heads = [...table.querySelectorAll("thead th")];
      return { index: i, cls: table.className, cols: heads.map(describe) };
    });

    const filesHeader = [...document.querySelectorAll(".fb-columns .fb-col-sort")].map(btn => {
      const r = btn.getBoundingClientRect();
      const icon = btn.querySelector("svg");
      const ir = icon ? icon.getBoundingClientRect() : null;
      return { text: (btn.textContent ?? "").trim(), width: Math.round(r.width), iconGap: ir ? Math.round(ir.left - r.left) : null };
    });

    return { tables, filesHeader, url: location.pathname };
  });

  const issues = [];
  for (const t of report.tables) {
    for (const c of t.cols) {
      if (c.btn && c.btn.gap !== null && c.btn.gap > 24) {
        issues.push(`table${t.index} "${c.label}" gap=${c.btn.gap}px (rightEdgeInset=${c.btn.toRightEdge})`);
      }
    }
  }
  console.log(JSON.stringify({
    route,
    url: report.url,
    tables: report.tables.length,
    cols: report.tables.map(t => t.cols.length),
    filesHeader: report.filesHeader,
    issues,
    sample: report.tables[0]?.cols.slice(0, 4),
  }));

  await page.screenshot({ path: `${out}/gap-${route}.png`, fullPage: false, animations: "disabled" }).catch(() => {});
}

await browser.close();
