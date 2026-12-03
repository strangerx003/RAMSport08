import { chromium } from "playwright-core";

const html = `<!doctype html><style>
  body{margin:0}
  .wrap{width:1000px;overflow:auto;border:1px solid #ccc}
  table{border-collapse:separate;border-spacing:0;table-layout:fixed;font:12px sans-serif}
  td,th{border:1px solid #ddd;height:30px;padding:0}
  .a{width:max-content;min-width:100%}
  .b{width:max-content;min-width:100%}
  .c{width:max-content}
  .d{width:100%}
</style>
<div class="wrap">
  <table class="a"><colgroup><col style="width:100px"><col style="width:200px"><col style="width:150px"><col></colgroup>
  <thead><tr><th>A</th><th>B</th><th>C</th><th>F</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table>
</div>
<div class="wrap">
  <table class="b"><colgroup><col style="width:100px"><col style="width:200px"><col style="width:150px"><col style="width:0"></colgroup>
  <thead><tr><th>A</th><th>B</th><th>C</th><th>F</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table>
</div>
<div class="wrap">
  <table class="c"><colgroup><col style="width:100px"><col style="width:200px"><col style="width:150px"><col></colgroup>
  <thead><tr><th>A</th><th>B</th><th>C</th><th>F</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table>
</div>
<div class="wrap">
  <table class="d"><colgroup><col style="width:100px"><col style="width:200px"><col style="width:150px"><col></colgroup>
  <thead><tr><th>A</th><th>B</th><th>C</th><th>F</th></tr></thead><tbody><tr><td></td><td></td><td></td><td></td></tr></tbody></table>
</div>`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.setContent(html);
const out = await page.evaluate(() => [...document.querySelectorAll("table")].map((table, i) => ({
  i,
  cls: table.className,
  tableW: Math.round(table.getBoundingClientRect().width),
  cols: [...table.tHead.rows[0].cells].map(c => Math.round(c.getBoundingClientRect().width)),
})));
console.log(JSON.stringify(out, null, 1));

// Grow column B by 80 and re-measure each variant.
for (let i = 0; i < out.length; i += 1) {
  await page.evaluate(i => {
    const table = document.querySelectorAll("table")[i];
    table.querySelectorAll("col")[1].style.width = "280px";
  }, i);
}
const after = await page.evaluate(() => [...document.querySelectorAll("table")].map((table, i) => ({
  i,
  cls: table.className,
  tableW: Math.round(table.getBoundingClientRect().width),
  cols: [...table.tHead.rows[0].cells].map(c => Math.round(c.getBoundingClientRect().width)),
})));
console.log("AFTER", JSON.stringify(after, null, 1));
await browser.close();
