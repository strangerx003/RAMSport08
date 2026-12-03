import { chromium } from "playwright-core";

const html = `<!doctype html><style>
  body{margin:0}
  .wrap{width:1000px;overflow:auto;border:1px solid #ccc;margin-bottom:10px}
  table{border-collapse:separate;border-spacing:0;table-layout:fixed;font:12px sans-serif;width:max-content;min-width:100%}
  td,th{border:1px solid #ddd;height:30px;padding:0}
</style>
<div class="wrap">
  <table><colgroup><col style="width:100px"><col style="width:200px"><col style="width:150px"><col></colgroup>
  <thead><tr><th>A</th><th>B</th><th>C</th></tr></thead><tbody><tr><td></td><td></td><td></td></tr></tbody></table>
</div>
<div class="wrap">
  <table><colgroup><col style="width:100px"><col style="width:200px"><col style="width:150px"><col></colgroup>
  <thead><tr><th>A</th><th>B</th><th>C</th></tr></thead><tbody><tr><td></td><td></td><td></td></tr><tr><td colspan="3">wide</td></tr></tbody></table>
</div>`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.setContent(html);
const before = await page.evaluate(() => [...document.querySelectorAll("table")].map((t, i) => ({
  i,
  tableW: Math.round(t.getBoundingClientRect().width),
  headCols: [...t.tHead.rows[0].cells].map(c => Math.round(c.getBoundingClientRect().width)),
  colCount: t.querySelectorAll("colgroup > col").length,
  lastRowCells: [...t.tBodies[0].rows[t.tBodies[0].rows.length - 1].cells].map(c => Math.round(c.getBoundingClientRect().width)),
})));
console.log("BEFORE", JSON.stringify(before));
for (let i = 0; i < before.length; i += 1) {
  await page.evaluate(i => { document.querySelectorAll("table")[i].querySelectorAll("col")[1].style.width = "120px"; }, i);
}
const after = await page.evaluate(() => [...document.querySelectorAll("table")].map((t, i) => ({
  i,
  tableW: Math.round(t.getBoundingClientRect().width),
  headCols: [...t.tHead.rows[0].cells].map(c => Math.round(c.getBoundingClientRect().width)),
  lastRowCells: [...t.tBodies[0].rows[t.tBodies[0].rows.length - 1].cells].map(c => Math.round(c.getBoundingClientRect().width)),
})));
console.log("AFTER", JSON.stringify(after));
await browser.close();
