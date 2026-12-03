import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const base = "http://localhost:3000";
const out = "C:/Users/SIVA SAI/AppData/Local/Temp/opencode/ramsport-files";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
await ctx.request.post(base + "/api/auth/login", { data: { username: "user", password: "user" } });

const projectName = "Demo traction project";
const create = await ctx.request.post(base + "/api/files", { data: { action: "create-project", name: projectName } });
const created = await create.json();
console.log("project", create.status(), JSON.stringify(created));
const projectPath = created.relativePath;
if (!projectPath) { await browser.close(); process.exit(1); }

const folder = await ctx.request.post(base + "/api/files", { data: { action: "create-folder", parent: projectPath, name: "Safety case" } });
console.log("folder", folder.status(), JSON.stringify(await folder.json()));

for (const [name, kind] of [["Traction RBD", "rbd"], ["Brake FMECA", "fmeca"], ["Field returns", "data"], ["Weibull duty cycle", "weibull"]]) {
  const body = { path: `${projectPath}/${name}.${kind}`, data: { name } };
  const res = await ctx.request.put(base + "/api/files/content", { data: body });
  console.log("file", name, res.status());
}

await ctx.addInitScript(() => {
  try {
    localStorage.setItem("ramsport-theme", "light");
    sessionStorage.setItem("ramsport-tab-session", "active");
    document.cookie = "ramsport-theme=light; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch {}
});
const page = await ctx.newPage();
await page.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".fb-row", { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/1440_light_rows.png` });

const metrics = await page.evaluate(() => {
  const row = document.querySelector(".fb-row");
  const cols = document.querySelector(".fb-columns");
  return {
    row: row?.getBoundingClientRect().toJSON(),
    rowCells: row ? [...row.children].map(c => Math.round(c.getBoundingClientRect().width)) : [],
    columns: cols ? [...cols.children].map(c => Math.round(c.getBoundingClientRect().width)) : [],
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});
console.log(JSON.stringify(metrics));

// Open the demo project and capture the details list.
await page.locator(".fb-row", { hasText: projectName }).first().dblclick();
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/1440_light_project.png` });

await ctx.close();
await browser.close();
console.log("done");
