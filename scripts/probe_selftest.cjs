// Self-test for desk_probe.js against a Frappe-shaped fixture. Usage: PLAYWRIGHT=/path/to/node_modules/playwright node scripts/probe_selftest.cjs
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const assert = require("assert");
const probe = require("fs").readFileSync(require("path").join(__dirname, "desk_probe.js"), "utf8");
const html = `<div class="page-container"><div class="page-head"><button class="btn btn-primary">Save</button><button class="btn btn-primary">Approve</button></div>
<div class="layout-main-section">
 <div class="form-tabs"><a class="nav-link">Details</a><a class="nav-link">More</a></div>
 <div class="form-section"><div class="section-head">Identity</div>
  <div class="form-column" style="height:300px">${[1,2,3,4].map(i=>`<div class="frappe-control" data-fieldtype="Data" data-fieldname="f${i}"><label for="i${i}">F${i}</label><input id="i${i}"></div>`).join("")}</div>
  <div class="form-column" style="height:60px"><div class="frappe-control" data-fieldtype="Check" data-fieldname="c1"><input type="checkbox" aria-label="c"></div></div></div>
 <div class="form-section"><div class="section-head">Lonely</div><div class="form-column"><div class="frappe-control" data-fieldtype="Data" data-fieldname="solo"><input aria-label="solo"></div></div></div>
 <div style="height:500px"></div>
 <div class="frappe-control" data-fieldtype="HTML"><div class="la-x" style="color:#ff0000;padding:6px">Status NOT_ASKED for LA-MEM-00180</div></div>
 <div class="widget"></div><div class="custom-block-widget-box"><div id="host"></div></div>
 <button><svg width="10" height="10"></svg></button>
</div></div>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.setContent(html);
  await p.evaluate(() => { const r = document.getElementById("host").attachShadow({ mode: "open" }); r.innerHTML = '<div style="background:rgb(1,2,3)">Points loyal_arrow_winback</div>'; });
  const r = await p.evaluate(probe);
  assert.equal(r.form.fields_visible, 6); assert.equal(r.form.tabs, 2);
  assert.equal(r.form.sparse_sections.length, 1); assert.equal(r.form.column_imbalance.length, 1);
  assert.equal(r.primary_buttons, 2); assert.equal(r.empty_widgets, 1);
  assert.equal(r.inline_styles, 2); assert.equal(r.raw_colors, 2); assert.equal(r.unlabeled_controls, 1);
  assert.deepEqual(r.enum_like_text.sort(), ["LA-MEM-00180", "NOT_ASKED", "loyal_arrow_winback"]);
  assert.equal(r.dead_zone_flag, true);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => { document.body.insertAdjacentHTML("beforeend", '<div style="width:600px">wide</div>'); });
  assert.equal((await p.evaluate(probe)).h_overflow, true);
  console.log("desk_probe self-test: OK");
  await b.close();
})();
