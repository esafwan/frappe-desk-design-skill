// Self-test for desk_probe.js and fingerprint_diff.cjs against Frappe-shaped fixtures.
// Usage: PLAYWRIGHT=/path/to/node_modules/playwright node scripts/probe_selftest.cjs
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const assert = require("assert");
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const probe = fs.readFileSync(path.join(__dirname, "desk_probe.js"), "utf8");

const TOKENS = `<style>:root{--la-text:rgb(20,20,20);--la-surface:rgb(255,255,255);--la-border:rgb(220,220,220);--la-sp-2:8px;--la-sp-4:16px;--la-r-md:8px;--la-fs-ui:13px}
body{color:var(--la-text);font-size:var(--la-fs-ui)}
.la-card,.frappe-card{background:var(--la-surface);border:1px solid var(--la-border);border-radius:var(--la-r-md);padding:var(--la-sp-4)}
.la-off{font-size:13.3px;border-radius:7px}</style>`;

// Everything wrong.
const BAD = `${TOKENS}<div class="page-container"><div class="page-head"><button class="btn btn-primary">Save</button><button class="btn btn-primary">Approve</button></div>
<div class="layout-main-section">
 <div class="form-tabs"><a class="nav-link">Details</a><a class="nav-link">More</a></div>
 <div class="form-section"><div class="section-head">Identity</div>
  <div class="form-column" style="height:300px">${[1, 2, 3, 4].map((i) => `<div class="frappe-control" data-fieldtype="Data" data-fieldname="f${i}"><label for="i${i}">F${i}</label><input id="i${i}"></div>`).join("")}</div>
  <div class="form-column" style="height:60px"><div class="frappe-control" data-fieldtype="Check" data-fieldname="c1"><input type="checkbox" aria-label="c"></div></div></div>
 <div class="form-section"><div class="section-head">Lonely</div><div class="form-column"><div class="frappe-control" data-fieldtype="Data" data-fieldname="solo"><input aria-label="solo"></div></div></div>
 <div style="height:500px"></div>
 <div class="frappe-control" data-fieldtype="HTML"><div class="la-x" style="color:#ff0000;padding:6px">Status NOT_ASKED for LA-MEM-00180</div></div>
 <div class="frappe-control" data-fieldtype="HTML"><div>plain unstyled html field</div></div>
 <div class="la-off">drifted text</div>
 <div class="outer-scroll" style="overflow:auto;height:120px"><div class="inner-scroll" style="overflow:auto;height:300px"><div style="height:900px">tall</div></div></div>
 <div class="clipper" style="overflow:hidden;width:100px"><table style="width:400px"><tr><td>wide table</td></tr></table></div>
 <div class="widget"></div><div class="custom-block-widget-box"><div id="host"></div></div>
 <button><svg width="10" height="10"></svg></button>
</div></div>`;

// A clean screen: one primary, token-only card, styled HTML field, no scroll problems.
const GOOD = `${TOKENS}<div class="page-container"><div class="page-head"><button class="btn btn-primary">Add member</button></div>
<div class="layout-main-section"><div class="frappe-card">Native card</div>
 <div class="frappe-control" data-fieldtype="HTML"><div class="la-card">Balance 1,204 points</div></div></div></div>`;

// v16 desk shape: breadcrumb title (last label wins), button.es-button.primary-action (no .btn-primary), list rows, right rail.
const V16 = (route, body) => `${TOKENS}<div class="page-container" data-page-route="${route}"><div class="page-head flex"><div class="row page-head-content"><div class="page-title"><div class="title-area">
 <nav class="es-breadcrumbs"><ol><li><a class="es-breadcrumbs__item"><span class="es-breadcrumbs__label" style="font-size:16px">Member</span></a></li><li><span class="es-breadcrumbs__item"><span class="es-breadcrumbs__label" style="font-size:18px">Demo</span></span></li></ol></nav></div></div>
 <button class="es-button primary-action" style="height:28px">Save</button></div></div><div class="layout-main-section">${body}</div></div>`;
const V16_LIST = V16("List/Loyalty Member/List", `<div class="list-row-container"><header class="level list-row-head">Name</header></div><div class="list-row-container" style="height:43px"><div class="level list-row">A</div></div><div class="list-row-container" style="height:43px">B</div>`);
const V16_FORM = V16("Loyalty Member content page-container editable-form", `<div class="form-section card-section"><div class="section-body">x</div></div><div class="layout-side-section" style="width:277px;height:100px"></div>`)
	.replace('data-page-route="Loyalty Member content page-container editable-form"', 'data-page-route="Loyalty Member" class="page-container editable-form"').replace('<div class="page-container" ', '<div ');

const run = async (p, html, w = 1440, h = 900) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(html); return p; };

(async () => {
	const b = await chromium.launch();
	let p = await b.newPage();

	await run(p, BAD);
	await p.evaluate(() => { const r = document.getElementById("host").attachShadow({ mode: "open" }); r.innerHTML = '<div style="background:rgb(1,2,3)">Points loyal_arrow_winback</div>'; });
	const r = await p.evaluate(probe);
	assert.equal(r.form.fields_visible, 6); assert.equal(r.form.tabs, 2);
	assert.equal(r.form.sparse_sections.length, 1); assert.equal(r.form.column_imbalance.length, 1);
	assert.equal(r.primary_buttons, 2); assert.equal(r.empty_widgets, 1);
	assert.equal(r.inline_styles, 2); assert.equal(r.raw_colors, 2); assert.equal(r.unlabeled_controls, 1);
	assert.deepEqual(r.enum_like_text.sort(), ["LA-MEM-00180", "NOT_ASKED", "loyal_arrow_winback"]);
	assert.equal(r.dead_zone_flag, true);
	// standing checks
	assert.ok(r.scroll.nested.some((s) => s.includes("inner-scroll")), "nested scroller");
	assert.ok(r.scroll.inner_vertical.length >= 2, "inner vertical scrollers");
	assert.ok(r.scroll.clipped.some((s) => s.includes("clipper")), "clipped table");
	assert.ok(r.design.unstyled_blocks.some((s) => s.includes("plain unstyled")), "unstyled html field");
	assert.ok(r.design.unstyled_blocks.some((s) => s.startsWith("block")), "unstyled custom block");
	assert.ok(r.tokens.defined >= 7, "tokens read");
	assert.ok(r.tokens.drift_samples.some((s) => s.startsWith("la-off") && /font-size/.test(s) && /radius/.test(s)), "token drift");
	for (const code of ["HF-S2", "HF-S3", "HF-D1", "HF-D2", "HF-C1"]) assert.ok(r.hard_fails.some((f) => f.startsWith(code)), code);

	await run(p, BAD, 1024, 768);
	await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div style="width:1300px">wide</div>'));
	const r1024 = await p.evaluate(probe);
	assert.equal(r1024.h_overflow, true); assert.ok(r1024.hard_fails.some((f) => f.startsWith("HF-S1")), "HF-S1 at 1024");

	await run(p, GOOD);
	const g = await p.evaluate(probe);
	assert.deepEqual(g.hard_fails, [], "clean screen has no hard fails: " + JSON.stringify(g.hard_fails));
	assert.equal(g.tokens.drift, 0);

	// HF-C1 allow-rule: a stock Number Card paints its stored colour inline on the big value inside .frappe-island-root: counted apart, not a fail.
	// Any other inline raw colour (outside the island, on another element, or beside other declarations) still fails.
	const CARD = (cls, style, island = true) => `<div class="${island ? "frappe-island-root" : "plain-root"}"><div class="${cls}" style="${style}">12</div></div>`;
	await run(p, GOOD.replace("</div></div>", CARD("relative flex text-3xl-semibold", "color: rgb(203, 41, 41);") + "</div></div>")); // appended inside .layout-main-section
	let st = await p.evaluate(probe);
	assert.equal(st.raw_colors, 0, "stock card colour is allowed"); assert.equal(st.raw_colors_stock_card, 1);
	assert.ok(!st.hard_fails.some((f) => f.startsWith("HF-C1 raw")), "no HF-C1 raw colour for a stock card");
	for (const [cls, style, island] of [["relative text-3xl-semibold", "color: rgb(203, 41, 41); padding: 4px;", true], ["relative text-3xl-semibold", "color: rgb(203, 41, 41);", false], ["la-x", "color: rgb(203, 41, 41);", true]]) {
		await run(p, GOOD.replace("</div></div>", CARD(cls, style, island) + "</div></div>"));
		st = await p.evaluate(probe);
		assert.equal(st.raw_colors, 1, "still fails: " + cls + " | " + style + " | island=" + island); assert.equal(st.raw_colors_stock_card, 0);
		assert.ok(st.hard_fails.some((f) => f.startsWith("HF-C1 raw colour")), "HF-C1 raw colour reported");
	}

	// v16 selectors (A1): title_size, primary_pos, row_height, rail_width, page_type must be measured, not null.
	await run(p, V16_LIST);
	const v = (await p.evaluate(probe)).fingerprint;
	assert.equal(v.title_size, 18, "v16 title = last breadcrumb label"); assert.ok(v.primary_pos && v.primary_pos.in_head, "v16 primary in head");
	assert.equal(v.row_height, 43, "list body row height, header excluded"); assert.equal(v.page_type, "list"); assert.equal(v.rail_width, 0);
	await run(p, V16_FORM);
	const vf = await p.evaluate(probe);
	assert.equal(vf.fingerprint.page_type, "form"); assert.equal(vf.fingerprint.rail_width, 277); assert.ok(vf.fingerprint.section_card, "section_card");
	assert.equal(vf.primary_buttons, 1, "primary-action counted once");

	// HF-S5: shell shifts are reported apart; only post-route page shifts count; value is the largest session window.
	p = await b.newPage(); await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(600);
	await p.setContent(`${TOKENS}<div class="main-section" id="ms" style="position:relative"><div class="layout-main-section"><div id="pg" style="height:50px">x</div></div></div>`);
	const shift = async (id, px) => { await p.evaluate(([id, px]) => { document.getElementById(id).style.marginLeft = px + "px"; }, [id, px]); await p.evaluate(() => new Promise((r) => setTimeout(r, 150))); };
	await p.waitForTimeout(200); // let first paint land so the next change is a shift
	await shift("ms", 300); // shell shift before the route
	const since = await p.evaluate(() => { window.__la_probe_since = performance.now() + 1; return window.__la_probe_since; });
	await p.waitForTimeout(50);
	await p.evaluate(() => { document.getElementById("pg").style.cssText = "height:50px"; });
	const none = await p.evaluate(probe);
	assert.ok(none.perf.cls_shell > 0, "shell shift reported as cls_shell "); assert.equal(none.perf.cls, 0, "shell + pre-route shifts not charged to page");
	await p.evaluate(() => { const d = document.createElement("div"); d.id = "late"; d.style.height = "10px"; document.getElementById("pg").before(d); });
	await p.evaluate(() => new Promise((r) => setTimeout(r, 150)));
	await p.evaluate(() => { document.getElementById("late").style.height = "400px"; });
	await p.evaluate(() => new Promise((r) => setTimeout(r, 150)));
	const page = await p.evaluate(probe);
	assert.ok(page.perf.cls > 0, "page shift after route start counted: " + page.perf.cls);
	assert.ok(page.perf.cls <= 1, "windowed, not unbounded sum");

	// fingerprint_diff: same screen passes; a moved primary action and a different card radius fail.
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fp-"));
	fs.writeFileSync(path.join(dir, "base.json"), JSON.stringify(g));
	await run(p, GOOD.replace('<div class="page-head"><button class="btn btn-primary">Add member</button></div>', '<div class="page-head"></div>').replace('<div class="layout-main-section">', '<div class="layout-main-section"><button class="btn btn-primary">Add member</button>')
		.replace("Native card</div>", 'Native card</div><style>.la-card{border-radius:4px}</style>'));
	fs.writeFileSync(path.join(dir, "moved.json"), JSON.stringify(await p.evaluate(probe)));
	const diff = (f) => cp.spawnSync(process.execPath, [path.join(__dirname, "fingerprint_diff.cjs"), path.join(dir, "base.json"), path.join(dir, f)], { encoding: "utf8" });
	assert.equal(diff("base.json").status, 0, diff("base.json").stdout);
	const moved = diff("moved.json");
	assert.equal(moved.status, 1); assert.match(moved.stdout, /HF-L1 primary action not in page head/); assert.match(moved.stdout, /HF-C2 la_card.radius/);
	fs.rmSync(dir, { recursive: true });

	// RB-2 HF-E0: a crashed page must fail and return nothing else; healthy fixtures must not trip it.
	const CRASH_MODAL = `${TOKENS}<div class="page-container"><div class="layout-main-section"><div>stale content</div></div></div><div class="modal show" style="display:block;position:fixed;top:0;left:0;width:400px;height:200px"><div class="modal-title">Server Error</div><div class="msgprint">Traceback (most recent call last)</div></div>`;
	await run(p, CRASH_MODAL); let c = await p.evaluate(probe);
	assert.equal(c.hard_fails.length, 1, "HF-E0 returns only itself: " + JSON.stringify(c.hard_fails)); assert.match(c.hard_fails[0], /^HF-E0 .*Server Error/);
	await run(p, `${TOKENS}<div class="page-container"><div class="page-head"></div><div class="layout-main-section"></div><div class="page-body"><div id="isl"></div></div></div>`);
	await p.evaluate(() => { document.getElementById("isl").attachShadow({ mode: "open" }).innerHTML = "<h1>Find a member</h1><p>Type a name, phone or member number.</p>"; });
	c = await p.evaluate(probe); assert.ok(!c.hard_fails.some((f) => f.startsWith("HF-E0")), "island rendering inside a shadow root is not blank: " + JSON.stringify(c.hard_fails));
	await run(p, `${TOKENS}<div class="page-container"><div class="layout-main-section"></div></div>`); c = await p.evaluate(probe);
	assert.match(c.hard_fails[0], /^HF-E0 .*blank main section/, "blank body");
	await run(p, `${TOKENS}<div class="page-container"><div class="layout-main-section"><div class="page-card"><p>Page loyalty-memberz not found</p></div></div></div>`); c = await p.evaluate(probe);
	assert.match(c.hard_fails[0], /^HF-E0 .*not found/, "not found page");
	await run(p, `${TOKENS}<div class="page-container"></div>`); c = await p.evaluate(probe);
	assert.match(c.hard_fails[0], /^HF-E0 .*no visible screen root/, "no screen root: chain ends at an empty body");
	await run(p, GOOD); await p.evaluate(() => { window.__la_probe_route = "List/Loyalty Member/List"; window.frappe = { get_route_str: () => "Workspaces/Happiol" }; });
	c = await p.evaluate(probe); assert.match(c.hard_fails[0], /^HF-E0 .*route mismatch/, "route mismatch");
	await p.evaluate(() => { window.frappe = { get_route_str: () => "List/Loyalty Member/List" }; });
	c = await p.evaluate(probe); assert.deepEqual(c.hard_fails, [], "matching route passes"); await p.evaluate(() => { delete window.__la_probe_route; delete window.frappe; });

	// RB-2 cell clipping (td / list-row-col) and header/cell misalignment.
	const LIST = (rowCss, colCss) => `${TOKENS}<div class="page-container"><div class="layout-main-section"><div class="list-row-container"><div class="list-row-head level" style="display:flex"><div class="list-row-col" style="width:200px">Name</div><div class="list-row-col" style="width:200px">Tier</div></div></div>
	<div class="list-row-container"><div class="list-row level" style="display:flex;${rowCss}"><div class="list-row-col" style="width:200px;${colCss}">Ada Lovelace long long long name</div><div class="list-row-col" style="width:200px">Gold</div></div></div></div></div>`;
	await run(p, LIST("", "")); c = await p.evaluate(probe);
	assert.ok(!c.hard_fails.some((f) => /HF-L2|clipped cell/.test(f)), "aligned list is clean: " + JSON.stringify(c.hard_fails));
	await run(p, LIST("padding-left:30px", "")); c = await p.evaluate(probe);
	assert.ok(c.hard_fails.some((f) => f.startsWith("HF-L2")), "misaligned header/cell"); assert.ok(c.scroll.misaligned_columns.length >= 1);
	await run(p, LIST("", "white-space:nowrap;overflow:hidden;width:60px")); c = await p.evaluate(probe);
	assert.ok(c.hard_fails.some((f) => /^HF-S3 clipped cell/.test(f)), "cell clipped without ellipsis+title");
	await run(p, LIST("", "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:200px").replace("Ada Lovelace long", '<span title="full">Ada Lovelace long</span>'.replace(/<[^>]+>/g, "") && "Ada Lovelace long").replace('class="list-row-col" style="width:200px;white', 'title="Ada Lovelace" class="list-row-col" style="width:60px;white'));
	c = await p.evaluate(probe); assert.ok(!c.hard_fails.some((f) => /clipped cell/.test(f)), "ellipsis with title is designed truncation");
	const tdb = `${TOKENS}<div class="page-container"><div class="layout-main-section"><table class="frappe-card" style="table-layout:fixed;width:100px"><tr><td style="overflow:hidden;white-space:nowrap;width:50px">Very long cell text here</td></tr></table></div></div>`;
	await run(p, tdb); c = await p.evaluate(probe); assert.ok(c.hard_fails.some((f) => /^HF-S3 clipped cell/.test(f)), "td clipped");


	// ---- probe-gaps spec: P1-P3, A1, T1 -----------------------------------------------------------------
	const setOpts = (o) => p.evaluate((o) => { window.__la_probe_opts = o; }, o);
	const probeWith = async (html, o, w = 1440, h = 900) => { await run(p, html, w, h); await setOpts(o || {}); return p.evaluate(probe); };
	const E0 = (r) => (r.hard_fails[0] || "").startsWith("HF-E0");
	const BASE = "<style>body{margin:0;font:16px/1.4 sans-serif;color:#171717;background:#fff}</style>";
	const COUNTER = (inner) => `${BASE}<div id="app"><header style="height:48px">Counter</header><main style="padding:16px"><h1>Bill</h1><p>Ada Lovelace, 120 points</p>${inner || ""}</main></div>`;
	// P1: counter-shaped #app page, no .layout-main-section.
	c = await probeWith(COUNTER('<div class="bill-card" style="height:60px;width:200px">Total 12.50</div>'), { expect: ".bill-card" });
	assert.equal(c.root_used, "#app"); assert.ok(!E0(c), "#app page is not HF-E0: " + JSON.stringify(c.hard_fails));
	assert.deepEqual(c.expect.missing, []); assert.equal(c.expect_missing, false);
	c = await probeWith(`${BASE}<body class="la-guest"><div class="la-guest__wrap"><main class="la-guest__card"><h1>Welcome back</h1></main></div></body>`, {});
	assert.equal(c.root_used, "main.la-guest__card"); assert.ok(!E0(c));
	c = await probeWith(`${BASE}<div class="page-content-wrapper"><p>You are unsubscribed</p></div>`, {}); assert.equal(c.root_used, ".page-content-wrapper");
	c = await probeWith(`${BASE}`, {}); assert.match(c.hard_fails[0], /^HF-E0 .*no visible screen root/); assert.equal(c.root_used, "body");
	c = await probeWith(`${BASE}<p>just text</p>`, {}); assert.equal(c.root_used, "body"); assert.ok(!E0(c), "body with visible text is a root");
	// P2: expected element.
	c = await probeWith(COUNTER(), { expect: ".bill-card" });
	assert.match(c.hard_fails[0], /^HF-E0 .*expect missing: \.bill-card/); assert.deepEqual(c.expect.missing, [".bill-card"]);
	c = await probeWith(COUNTER('<div class="bill-card">Total 12.50</div>'), { expect: [".bill-card"] });
	assert.ok(!E0(c)); assert.equal(c.expect.found[".bill-card"], 1);
	c = await probeWith(COUNTER('<div class="bill-card" style="display:inline-block;width:10px;height:10px">x</div>'), { expect: ".bill-card" }); assert.ok(E0(c), "1 char and tiny box does not prove render");
	c = await probeWith(COUNTER('<div class="bill-card" style="height:60px;width:200px"></div>'), { expect: ".bill-card", expect_min: 2 }); assert.ok(E0(c), "expect_min 2");
	c = await probeWith(COUNTER(), {}); assert.equal(c.expect_missing, true); assert.equal(c.expect, null); assert.ok(!E0(c), "no expect is flagged for after_check, not an E0");
	const ERRCARD = '<div class="la-pg__state la-pg__state--error"><h2>Journey editor unavailable</h2><p>Try again later.</p></div>';
	c = await probeWith(COUNTER(ERRCARD), { expect: ".la-pg__state" }); assert.match(c.hard_fails[0], /^HF-E0 .*designed error state: Journey editor unavailable/); assert.equal(c.state_seen, "error");
	c = await probeWith(COUNTER(ERRCARD), { expect: ".la-pg__state", state: "error" }); assert.ok(!E0(c), "declared error state passes: " + JSON.stringify(c.hard_fails)); assert.equal(c.state_declared, "error");
	c = await probeWith(COUNTER('<div class="la-obj__state--denied">No access</div>'), {}); assert.ok(E0(c), "la-obj denied");
	c = await probeWith(COUNTER('<div role="alert">Could not load the report</div>'), {}); assert.ok(E0(c), "role=alert with error text");
	c = await probeWith(COUNTER('<div role="alert">Saved</div>'), {}); assert.ok(!E0(c), "role=alert without error text");
	c = await probeWith(COUNTER('<div class="la-pg__state la-pg__state--loading">Loading</div>'), {}); assert.match(c.hard_fails[0], /^HF-E0 .*still loading/);
	c = await probeWith(COUNTER('<div class="la-pg__state la-pg__state--loading">Loading</div>'), { state: "error" }); assert.match(c.hard_fails[0], /still loading/, "loading is never skipped");
	c = await probeWith(COUNTER('<div aria-busy="true" style="height:900px">busy</div>'), {}); assert.match(c.hard_fails[0], /still loading/, "aria-busy over 25% of root");
	c = await probeWith(COUNTER('<div aria-busy="true" style="height:20px">busy</div>'), {}); assert.ok(!E0(c), "small aria-busy is not a page load");
	const SVG = (inner) => `<svg width="1200" height="600" style="display:block">${inner}</svg>`;
	c = await probeWith(`${BASE}<div id="app"><main>${SVG("")}</main></div>`, {}); assert.match(c.hard_fails[0], /^HF-E0 .*blank canvas/, "empty svg over 40% of root");
	c = await probeWith(`${BASE}<div id="app"><main>${SVG("")}</main></div>`, { state: "empty" }); assert.ok(!E0(c), "blank canvas skipped when state empty");
	c = await probeWith(`${BASE}<div id="app"><main>${SVG('<rect x="10" y="10" width="100" height="40"/>')}</main></div>`, {}); assert.ok(!E0(c), "drawn svg passes");
	c = await probeWith(`${BASE}<div id="app"><main><div class="flow-canvas" style="height:600px"><div class="flow-grid" style="height:600px">grid</div></div></main></div>`, {}); assert.match(c.hard_fails[0], /blank canvas/, "canvas container with only a grid layer");
	c = await probeWith(`${BASE}<div id="app"><main><div class="flow-canvas" style="height:600px"><div class="flow-grid">grid</div><div class="node">Welcome email</div></div></main></div>`, {}); assert.ok(!E0(c), "canvas container with a node passes");
	c = await probeWith(`${BASE}<div id="app"><main><canvas id="cv" width="800" height="400" style="display:block"></canvas></main></div>`, {}); assert.match(c.hard_fails[0], /blank canvas/, "uniform <canvas>");
	await p.evaluate(() => { const g = document.getElementById("cv").getContext("2d"); g.fillStyle = "#f00"; g.fillRect(380, 180, 40, 40); }); await setOpts({}); c = await p.evaluate(probe); assert.ok(!E0(c), "drawn <canvas>");
	// route on non-desk paths: pathname compared, query ignored. Real URLs come from a routed fake origin.
	const goAt = async (url, html, o = {}) => { await p.unroute("http://fixture.test/**").catch(() => {}); await p.route("http://fixture.test/**", (r) => r.fulfill({ contentType: "text/html", body: html })); await p.setViewportSize({ width: 1440, height: 900 }); await p.goto("http://fixture.test" + url); await setOpts(o); return p.evaluate(probe); };
	c = await goAt("/counter/bill?x=1", COUNTER(), { route: "/counter/bill/" }); assert.equal(c.route.match, true); assert.equal(c.route.resolved, "/counter/bill?x=1"); assert.ok(!E0(c), JSON.stringify(c.hard_fails));
	c = await goAt("/counter/bill", COUNTER(), { route: "/counter/home" }); assert.equal(c.route.match, false); assert.match(c.hard_fails[0], /route mismatch/);
	// P3 theme record
	c = await probeWith(`<style>body{margin:0;font:16px sans-serif;color:#eee}#app{background:#171717;min-height:600px}</style><div id="app"><p>Dark counter</p></div>`, {});
	assert.equal(c.theme.dark_applied, true); assert.ok(c.theme.page_bg_luminance < 0.2); assert.equal(c.theme.page_bg, "rgb(23, 23, 23)"); assert.equal(c.theme.data_theme, null); assert.equal(c.theme_name, "light");
	c = await probeWith(COUNTER(), {}); assert.equal(c.theme.dark_applied, false); assert.equal(c.theme.prefers_dark, false);
	{ const pd = await b.newPage({ colorScheme: "dark" }); await pd.setViewportSize({ width: 390, height: 844 });
		await pd.setContent(`<style>body{margin:0;font:16px sans-serif;background:#fff;color:#171717}@media (prefers-color-scheme:dark){body{background:#121212;color:#eee}}</style><div id="app"><p>Guest</p></div>`);
		const d = await pd.evaluate(probe); assert.equal(d.theme.prefers_dark, true); assert.equal(d.theme.dark_applied, true); await pd.close(); }
	// A1 contrast pairs
	const CT = (css, txt = "Sample text") => `${BASE}<div id="app"><main><div id="t" style="${css}">${txt}</div></main></div>`;
	c = await probeWith(CT("color:#999;background:#fff"), {}); assert.equal(c.contrast.fails.length, 1); assert.equal(c.contrast.fails[0].ratio, 2.85); assert.equal(c.contrast.fails[0].need, 4.5);
	assert.match(c.hard_fails.find((f) => f.startsWith("HF-A1")), /^HF-A1 text contrast below AA \(1 pairs, worst 2\.85:1\)$/);
	c = await probeWith(CT("color:#636363;background:#fff"), {}); assert.equal(c.contrast.fails.length, 0); assert.ok(c.contrast.checked >= 1);
	c = await probeWith(CT("color:#949494;background:#fff;font-size:24px"), {}); assert.equal(c.contrast.fails.length, 0, "large text needs 3.0 (3.03 passes)");
	c = await probeWith(CT("color:#949494;background:#fff;font-size:19px;font-weight:700"), {}); assert.equal(c.contrast.fails.length, 0, "18.66px bold is large");
	c = await probeWith(CT("color:#949494;background:#fff;font-size:19px;font-weight:400"), {}); assert.equal(c.contrast.fails.length, 1, "19px regular is not large");
	c = await probeWith(`${BASE}<div id="app"><main><button disabled style="color:#999;background:#fff;border:1px solid #ccc">Disabled</button><button disabled><span style="color:#999">Nested</span></button></main></div>`, {}); assert.equal(c.contrast.fails.length, 0, "disabled control exempt");
	c = await probeWith(CT("color:#999;background:linear-gradient(#fff,#eee)"), {}); assert.equal(c.contrast.fails.length, 0); assert.ok(c.contrast.unknown >= 1, "gradient -> unknown");
	c = await probeWith(CT("color:#999;background:#fff;opacity:0"), {}); assert.equal(c.contrast.fails.length, 0, "opacity 0 skipped");
	c = await probeWith(CT("color:#777;background:#fff;opacity:.5"), {}); assert.equal(c.contrast.fails.length, 1, "ancestor opacity multiplies into foreground alpha");
	c = await probeWith(`${BASE}<div id="app"><main><span class="sr-only" style="position:absolute;color:#fff;background:#fff">hidden label</span></main></div>`, {}); assert.equal(c.contrast.fails.length, 0, ".sr-only skipped");
	c = await probeWith(`${BASE}<div id="app" style="background:#171717"><main><p style="color:#222">Dark on dark</p><p style="color:#eee">Light on dark</p></main></div>`, {}); assert.equal(c.contrast.fails.length, 1, "bg walk finds the opaque ancestor");
	c = await probeWith(`${BASE}<div id="app"><main><div style="background:rgba(0,0,0,.9)"><p style="color:#555">Translucent layer over white</p></div></main></div>`, {}); assert.equal(c.contrast.fails.length, 1, "alpha layers composite over what lies below");
	c = await probeWith(`${BASE}<div id="app"><main><input placeholder="Search member" style="color:#171717"><style>input::placeholder{color:#aaa}</style></main></div>`, {}); assert.equal(c.contrast.fails.length, 1, "placeholder contrast");
	c = await probeWith(`${BASE}<div id="app"><main><p>x<span style="color:#999">same colour</span><span style="color:#999">same colour</span></p></main></div>`, {}); assert.equal(c.contrast.fails.length, 1); assert.equal(c.contrast.fails[0].count, 2, "dedupe by fg|bg|need");
	c = await probeWith(`${BASE}<div id="app"><main><input style="border:1px solid #ddd;background:#fff"><input style="border:1px solid #767676;background:#fff"></main></div>`, {}); assert.equal(c.control_boundary.checked, 2); assert.equal(c.control_boundary.below_3, 1);
	// T1 touch targets
	const TT = (inner) => `${BASE}<div id="app"><main>${inner}</main></div>`;
	await p.unroute("http://fixture.test/**").catch(() => {}); await p.goto("about:blank");
	c = await probeWith(TT('<a href="#" style="display:block;height:20px;width:120px">Change member</a>'), {}); // path is about:blank: not touch yet
	assert.equal(c.touch_targets, null); assert.equal(c.small_targets, 1, "desk small target is still reported");
	c = await probeWith(TT('<a href="#" style="display:block;height:20px;width:120px">Change member</a>'), { touch: true }); assert.equal(c.touch_targets.below_44, 1);
	assert.ok(c.hard_fails.includes("HF-T1 touch target under 44px (1)"), JSON.stringify(c.hard_fails)); assert.equal(c.touch_targets.samples[0].h, 20);
	c = await probeWith(TT('<label style="display:flex;align-items:center;height:48px;width:300px"><input type="checkbox" style="width:16px;height:16px;margin:0"> I agree to the terms of the programme</label>'), { touch: true });
	assert.equal(c.touch_targets.below_44, 0, "16px checkbox inside a 48px label passes: " + JSON.stringify(c.touch_targets)); assert.equal(c.small_targets, 0, "label box counts on desk too");
	c = await probeWith(TT('<input type="checkbox" style="width:16px;height:16px"><span>no label wrapper</span>'), { touch: true }); assert.equal(c.touch_targets.below_44, 1, "bare checkbox fails");
	c = await probeWith(TT('<input type="checkbox" id="k" style="width:16px;height:16px"><label for="k" style="display:inline-block;height:48px;width:300px;line-height:48px">Label for</label>'), { touch: true }); assert.equal(c.touch_targets.below_44, 0, "label[for] box counts");
	c = await probeWith(TT('<input type="text" style="opacity:1;width:0;height:30px;border:0;padding:0"><input type="hidden" name="x"><input aria-hidden="true" style="height:10px;width:10px">'), { touch: true }); assert.equal(c.touch_targets.checked, 0, "hidden inputs are not targets"); assert.equal(c.small_targets, 0);
	c = await probeWith(TT('<div aria-hidden="true"><button style="height:10px">x</button></div><div inert><button style="height:10px">y</button></div><button class="sr-only" style="position:absolute;width:1px;height:1px;clip:rect(0,0,0,0)">z</button>'), { touch: true }); assert.equal(c.touch_targets.checked, 0, "aria-hidden, inert, sr-only");
	c = await probeWith(TT('<p>This paragraph is well over twenty characters long and has an <a href="#">inline link</a> in the middle of it.</p>'), { touch: true }); assert.equal(c.touch_targets.below_44, 0, "inline link in a long sentence exempt");
	c = await probeWith(TT('<div><a href="#" style="display:inline-block">Cancel</a></div>'), { touch: true }); assert.equal(c.touch_targets.below_44, 1, "standalone link counts");
	c = await probeWith(TT('<div style="display:flex;gap:8px"><span>Customer: Ada Lovelace</span><a href="#">Change member</a></div>'), { touch: true }); assert.equal(c.touch_targets.below_44, 1, "link beside text in a flex row is standalone");
	c = await probeWith(TT('<div style="position:relative;height:60px"><button style="position:absolute;left:0;top:0;width:60px;height:60px">Pay</button><div style="position:absolute;left:0;top:0;width:60px;height:60px;background:#fff">cover</div></div>'), { touch: true }); assert.equal(c.touch_targets.checked, 0, "a target whose centre is covered by something else is not a target");
	c = await probeWith(TT('<div style="height:2000px"></div><button style="height:44px;width:100px">Far below</button>'), { touch: true }); assert.equal(c.touch_targets.checked, 1, "off-screen target is scrolled into view"); assert.equal(await p.evaluate(() => scrollY), 0, "scroll restored");
	c = await probeWith(TT('<button style="height:44px;width:44px">OK</button>'), { touch: true }); assert.equal(c.touch_targets.below_44, 0);
	// touch auto-detection by path and body.la-guest
	const LINK = TT('<a href="#" style="display:block;height:20px;width:100px">Link</a>');
	c = await goAt("/counter/bill", LINK); assert.equal(c.touch_surface, true, "/counter path is touch"); assert.ok(c.hard_fails.some((f) => f.startsWith("HF-T1")));
	c = await goAt("/api/method/happiol.unsubscribe_guest.unsubscribe", LINK); assert.equal(c.touch_surface, true, "unsubscribe path is touch");
	c = await goAt("/in/abc123", LINK); assert.equal(c.touch_surface, true, "/in/<token> is touch");
	c = await goAt("/app/loyalty-member", LINK); assert.equal(c.touch_surface, false, "desk is not touch");
	c = await goAt("/page", `<body class="la-guest">${LINK}</body>`); assert.equal(c.touch_surface, true, "body.la-guest is touch");
	c = await goAt("/counter/bill", LINK, { touch: false }); assert.equal(c.touch_surface, false, "opts.touch overrides");

	// Acceptance fixtures shaped like the review evidence (review #5/#6): the three cases the old probe passed or mis-failed.
	{
		const DESK = (body, extra = "") => `${TOKENS}<div class="page-container" data-page-route="journey/x"><div class="page-head"></div><div class="layout-main-section">${body}</div></div>${extra}`;
		// journey-winback 1440 dark / 390 light: editor shell with an empty canvas and no state
		c = await probeWith(DESK('<div class="la-journey"><div class="la-journey__canvas" style="height:600px;position:relative"><div class="la-journey__grid" style="position:absolute;inset:0"></div></div></div>'), {});
		assert.match(c.hard_fails[0], /^HF-E0 .*blank canvas/, "journey-winback empty canvas: " + JSON.stringify(c.hard_fails));
		// journey-winback 390 dark: "Journey editor unavailable" via stateHtml("error")
		c = await probeWith(DESK('<div class="la-pg__state la-pg__state--error"><h2>Journey editor unavailable</h2></div>'), {});
		assert.match(c.hard_fails[0], /^HF-E0 .*designed error state: Journey editor unavailable/);
		// rv-campaign: a "Not found" modal over a rendered page
		c = await probeWith(DESK("<p>stale report content that is long enough</p>", '<div class="modal show" style="display:block;position:fixed;top:0;left:0;width:400px;height:200px"><div class="modal-body">Campaign Report not found</div></div>'), { route: "loyalty-campaign/view/report" });
		assert.match(c.hard_fails[0], /^HF-E0 .*modal: Campaign Report not found/);
		// seed-counter: #app SPA, no .layout-main-section, root #app, no HF-E0
		await p.goto("about:blank"); c = await probeWith(COUNTER('<div class="counter-home" style="height:80px">Start a bill</div>'), { expect: ".counter-home" });
		assert.ok(!E0(c) && c.root_used === "#app", "seed-counter: " + JSON.stringify(c.hard_fails));
	}

	// F1 focus_capture: indicator present passes; outline:none with no replacement fails; skip link is skipped.
	{
		const focusCapture = require("./focus_capture.cjs"), fd = fs.mkdtempSync(path.join(os.tmpdir(), "fc-"));
		const FC = (css) => `<style>body{margin:0;background:#fff;font:16px sans-serif}${css}</style><a class="skip-link" href="#main">Skip to content</a><div class="page-head"><button class="primary-action">Save</button></div><div id="app"><main id="main"><a href="#x" id="first">First link</a></main></div>`;
		await p.goto("about:blank"); await setOpts({}); await p.setViewportSize({ width: 1440, height: 900 });
		await p.setContent(FC("a:focus-visible,button:focus-visible{outline:2px solid #005fcc;outline-offset:2px}"));
		let f = await focusCapture(p, path.join(fd, "ok"), { width: 1440 });
		assert.equal(f.hard_fails.length, 0, JSON.stringify(f)); assert.equal(f.targets[0].sel, "a#first", "skip link skipped"); assert.deepEqual(f.targets.map((t) => t.role), ["first-control", "primary"]);
		assert.ok(f.targets[0].ring_contrast >= 3); assert.ok(fs.existsSync(path.join(fd, "ok.png"))); assert.ok(fs.existsSync(path.join(fd, "ok.json")));
		await p.setContent(FC("a,button{outline:none}"));
		f = await focusCapture(p, path.join(fd, "bad"), { width: 1440 });
		assert.equal(f.hard_fails.length, 2); assert.match(f.hard_fails[0], /^HF-A2 no visible focus indicator: a#first/); assert.match(f.hard_fails[1], /button\.primary-action/);
		await p.setContent(FC("a:focus-visible,button:focus-visible{outline:2px solid #e8e8e8}"));
		f = await focusCapture(p, path.join(fd, "faint"), { width: 1440 }); assert.equal(f.hard_fails.length, 2, "ring under 3:1 fails");
		await p.setContent(FC("a:focus-visible,button:focus-visible{outline:none;box-shadow:0 0 0 3px #005fcc}"));
		f = await focusCapture(p, path.join(fd, "shadow"), { width: 1440 }); assert.equal(f.hard_fails.length, 0, "box-shadow ring counts: " + JSON.stringify(f));
		fs.rmSync(fd, { recursive: true });
	}

	// after_check.sh refuses identical pairs, stale befores, identical scrolled twins and dirty trees.
	{
		const sh = path.join(__dirname, "after_check.sh"), t = fs.mkdtempSync(path.join(os.tmpdir(), "ac-"));
		const g = (...a) => cp.spawnSync("git", ["-C", t + "/repo", "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8" });
		fs.mkdirSync(t + "/repo"); g("init", "-q"); fs.writeFileSync(t + "/repo/a", "1"); g("add", "a"); g("commit", "-qm", "base");
		const ev = t + "/ev"; fs.mkdirSync(ev);
		const old = new Date(Date.now() - 3600e3);
		const w = (n, d, when) => { fs.writeFileSync(ev + "/" + n, d); if (when) fs.utimesSync(ev + "/" + n, when, when); };
		fs.writeFileSync(t + "/repo/b", "2"); g("add", "b"); g("commit", "-qm", "lane first");
		const first = g("rev-parse", "HEAD").stdout.trim();
		const chk = () => cp.spawnSync("bash", [sh, ev, t + "/repo", first, "--lenient"], { encoding: "utf8" });
		w("before-1440.png", "AAA", old); w("after-1440.png", "BBB"); w("after-1440-scrolled.png", "CCC"); w("before-1440-scrolled.png", "DDD", old); w("fingerprint-diff.txt", "ok");
		let a = chk(); assert.equal(a.status, 0, "clean evidence passes: " + a.stdout + a.stderr);
		w("after-1440.png", "AAA"); a = chk(); assert.equal(a.status, 1); assert.match(a.stdout, /identical before\/after/);
		w("after-1440.png", "BBB"); w("before-1440.png", "AAA", new Date(Date.now() + 60e3)); a = chk(); assert.equal(a.status, 1); assert.match(a.stdout, /newer than the lane's first commit/);
		w("before-1440.png", "AAA", old); w("after-1440-scrolled.png", "BBB"); a = chk(); assert.equal(a.status, 1); assert.match(a.stdout, /scrolled shot identical/);
		w("after-1440-scrolled.png", "CCC"); fs.unlinkSync(ev + "/fingerprint-diff.txt"); a = chk(); assert.equal(a.status, 1); assert.match(a.stdout, /fingerprint-diff.txt missing/); w("fingerprint-diff.txt", "ok");
		fs.writeFileSync(t + "/repo/dirty", "x"); a = chk(); assert.equal(a.status, 1); assert.match(a.stdout, /dirty tree/);
		fs.rmSync(t, { recursive: true });
	}

	console.log("desk_probe + fingerprint_diff self-test: OK");
	await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
