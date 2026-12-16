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
	await run(p, `${TOKENS}<div class="page-container">no main</div>`); c = await p.evaluate(probe);
	assert.match(c.hard_fails[0], /^HF-E0 .*no visible/, "no main section");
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
		const chk = () => cp.spawnSync("bash", [sh, ev, t + "/repo", first], { encoding: "utf8" });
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
