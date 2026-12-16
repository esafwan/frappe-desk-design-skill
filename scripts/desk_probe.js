// desk_probe.js - measurable layout/consistency facts for one live Frappe desk screen.
// Run INSIDE the page; the file is one expression that returns a JSON-able object:
//   Playwright:  const probe = fs.readFileSync(PATH, "utf8"); const r = await page.evaluate(probe);
//   Browser MCP: evaluate with the file content as the function body/expression.
// Run at 1440x900, 1024x768 and 390x844, after the screen settles (desk is an SPA: perf.* is the first full load only).
// Numbers feed rubric evidence (references/process.md §3); they never replace looking at the screenshot.
// `hard_fails` lists standing-check failures (HF-*): each blocks PASS unless the verdict documents it as a
// false positive with a screenshot. `fingerprint` is diffed across screens of one page type (fingerprint_diff.cjs).
// Capture protocol (HF-S5): load /app once, wait idle, set window.__la_probe_since = performance.now(), navigate by
// frappe.set_route, settle, then probe. Hard-loading each screen charges the desk shell boot to it (cls_shell, reported apart).
// The probe scrolls the window to 400px and back to read sticky bars; run it after taking screenshots.
(() => {
	const vw = innerWidth, vh = innerHeight;
	const visible = (el) => {
		if (!el || !el.getClientRects().length) return false;
		const s = getComputedStyle(el);
		return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0;
	};
	const rect = (el) => el.getBoundingClientRect();
	const area = (el) => { const r = rect(el); return r.width * r.height; };
	// Desk keeps every visited page in the DOM; the current one is the largest visible main section.
	const main = [...document.querySelectorAll(".layout-main-section")].filter(visible).sort((a, b) => area(b) - area(a))[0] || document.body;
	// Walk light DOM + open shadow roots (Custom HTML Blocks render in shadow roots).
	const all = (root, sel, out = []) => {
		root.querySelectorAll(sel).forEach((n) => out.push(n));
		root.querySelectorAll("*").forEach((n) => { if (n.shadowRoot) all(n.shadowRoot, sel, out); });
		return out;
	};
	const sample = (arr, f, n = 8) => arr.slice(0, n).map(f);
	const label = (el) => (el.getAttribute("data-fieldname") || el.className || el.tagName).toString().slice(0, 60);

	// Form fields
	const SKIP = /^(Section Break|Column Break|Tab Break|HTML|Heading|Fold|Button|Vue Component)$/;
	const controls = all(main, ".frappe-control[data-fieldtype]").filter(visible)
		.filter((c) => !SKIP.test(c.getAttribute("data-fieldtype")));
	const editable = controls.filter((c) => c.querySelector("input:not([type=hidden]):not([readonly]), select, textarea:not([readonly]), .ql-editor, .ace_editor"));
	const aboveFold = editable.filter((c) => rect(c).top < vh);
	const sections = all(main, ".form-section").filter(visible).map((s) => {
		const n = s.querySelectorAll(".frappe-control[data-fieldtype]").length
			? [...s.querySelectorAll(".frappe-control[data-fieldtype]")].filter(visible).filter((c) => !SKIP.test(c.getAttribute("data-fieldtype"))).length : 0;
		const cols = [...s.querySelectorAll(":scope .form-column")].filter(visible).map((c) => Math.round(rect(c).height));
		const title = (s.querySelector(".section-head, .form-section-heading") || {}).textContent || "";
		return { title: title.trim().slice(0, 50), fields: n, cols };
	});
	const sparse = sections.filter((s) => s.fields > 0 && s.fields < 3);
	const imbalanced = sections.filter((s) => s.cols.length > 1 && Math.min(...s.cols) / Math.max(...s.cols, 1) < 0.5);
	const tabs = all(document, ".form-tabs .nav-link, .form-tabs-list .nav-link").filter(visible);

	// Actions
	// v16 desk renders the page primary as `button.es-button.primary-action` (no .btn-primary); v15 and dialogs still use .btn-primary.
	const primaries = [...new Set(all(document, ".page-head .primary-action, .page-head .btn-primary, .layout-main-section .btn-primary, .modal.show .btn-primary"))].filter(visible);

	// Workspace widgets and blocks
	const widgets = all(main, ".widget, .custom-block-widget-box").filter(visible);
	const emptyWidgets = widgets.filter((w) => {
		const host = w.querySelector("*") && [...w.querySelectorAll("*")].find((n) => n.shadowRoot);
		const txt = (w.innerText || "") + (host ? host.shadowRoot.textContent : "");
		return txt.trim().length < 3 && !w.querySelector("canvas, svg, img");
	});

	// Consistency: inline styles / raw colours in Happiol-owned DOM (la-* classes, HTML fields, block shadow roots)
	const owned = all(main, "[class*='la-'], .frappe-control[data-fieldtype='HTML'] *, [style]")
		.filter((n) => n.closest && (n.closest("[class*='la-'], .frappe-control[data-fieldtype='HTML']") || n.getRootNode() instanceof ShadowRoot));
	const styled = owned.filter((n) => n.hasAttribute("style") && /(color|background|padding|margin|font|border|width|height|gap)\s*:/i.test(n.getAttribute("style")));
	const rawColor = styled.filter((n) => /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(n.getAttribute("style")));

	// Accessibility
	const interactive = all(main.closest("body") || document, "button, a[href], input:not([type=hidden]), select, textarea, [role=button]").filter(visible);
	const nameOf = (el) => (el.getAttribute("aria-label") || el.getAttribute("title") || el.getAttribute("aria-labelledby")
		|| (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`) && "label") || el.getAttribute("placeholder") || el.innerText || el.value || "").trim();
	const unlabeled = interactive.filter((el) => !nameOf(el));
	const small = interactive.filter((el) => { const r = rect(el); return r.width > 0 && (r.width < 24 || r.height < 24) && !el.matches("[type=checkbox], [type=radio]") && !el.closest("p, li, td"); });

	// Copy: enum codes, snake_case and record IDs in visible text
	const ENUM = /\b[A-Z]{2,}(?:_[A-Z0-9]+)+\b|\b[a-z]+(?:_[a-z0-9]+){1,}\b|\b[A-Z]{2,}-[A-Z0-9]+-\d{3,}\b/g;
	const textHits = new Set();
	const walk = (root) => {
		const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		let t;
		while ((t = tw.nextNode()) && textHits.size < 15) {
			const p = t.parentElement;
			if (!p || p.closest("script, style, code, pre, .ace_editor, input, textarea") || !visible(p)) continue;
			(t.textContent.match(ENUM) || []).forEach((m) => textHits.add(m));
		}
		root.querySelectorAll("*").forEach((n) => { if (n.shadowRoot) walk(n.shadowRoot); });
	};
	walk(main);

	// Dead space: largest vertical gap between visible content boxes inside main (viewport coords)
	const leaves = all(main, "input, select, textarea, img, svg, canvas, button, a, p, span, td, th, label, h1, h2, h3, h4, h5, h6, li")
		.filter(visible).map(rect).filter((r) => r.height > 0 && r.width > 0).sort((a, b) => a.top - b.top);
	let gap = 0, bottom = leaves.length ? leaves[0].bottom : 0;
	leaves.forEach((r) => { if (r.top > bottom) gap = Math.max(gap, r.top - bottom); bottom = Math.max(bottom, r.bottom); });

	// ---- HF-E0 page not rendered: a crashed/blocked page must never be measured or passed -------------
	// Set window.__la_probe_route = "List/Loyalty Member/List" (or "app/loyalty-member") before probing to also check the route.
	const e0 = [];
	const ERR = /server error|not permitted|insufficient permission|not found|traceback|uncaught|something went wrong/i;
	[...document.querySelectorAll(".modal.show, .modal.in")].filter(visible).forEach((m) => {
		const t = (m.innerText || "").trim().replace(/\s+/g, " ");
		if (ERR.test(t) || m.querySelector(".msgprint, .msgprint-dialog")) e0.push("modal: " + t.slice(0, 80));
	});
	if (main === document.body) e0.push("no visible .layout-main-section");
	else {
		const mt = (main.innerText || "").trim();
		// Island/custom pages render outside .layout-main-section: blank only if the whole visible page body is empty too.
		const pg = [...document.querySelectorAll(".page-container")].filter(visible).sort((a, b) => area(b) - area(a))[0];
		const body = pg ? [...pg.children].filter((c) => !c.matches(".page-head, .page-head-content")) : [];
		const shadowText = (c) => [c, ...c.querySelectorAll("*")].some((n) => n.shadowRoot && (n.shadowRoot.textContent || "").trim().length > 20);
		const bodyHas = body.some((c) => visible(c) && ((c.innerText || "").trim() || shadowText(c) || c.querySelector("canvas, svg, img, input, select, table, .frappe-control, .datatable")));
		if (!mt && !bodyHas && !main.querySelector("canvas, svg, img, input, select, table, .frappe-control, .datatable")) e0.push("blank main section");
		if (mt.length < 400 && /page .*not found|^not found|404|does not exist/i.test(mt)) e0.push("not found: " + mt.replace(/\s+/g, " ").slice(0, 60));
	}
	const wantRoute = window.__la_probe_route;
	if (wantRoute) {
		const norm = (x) => decodeURIComponent(String(x)).replace(/^\/?(app\/)?/, "").replace(/\/+$/, "").toLowerCase().replace(/_/g, "-").replace(/\s+/g, "-");
		const got = (window.frappe && frappe.get_route_str) ? frappe.get_route_str() : location.pathname;
		const a = norm(wantRoute), g = norm(got), g2 = norm(location.pathname);
		// Desk routes can be requested as a slug path (loyalty-member/view/report) or the canonical route (List/Loyalty Member/Report).
		const seg = String(got).split("/"), slug = (x) => norm(x), alt = [g, g2];
		if (/^(List|Report)$/i.test(seg[0] || "") || seg[0] === "List") alt.push(slug(seg[1]) + (seg[2] && !/^list$/i.test(seg[2]) ? "/view/" + slug(seg[2]) : ""));
		if (seg[0] === "Form") alt.push(slug(seg[1]) + "/" + slug(seg[2] || ""), seg[2] && /^new-/.test(seg[2]) ? slug(seg[1]) + "/new" : "");
		if (/^Workspaces?$/.test(seg[0])) alt.push(slug(seg[seg.length - 1]));
		if (seg[0] === "query-report" || seg[0] === "Report") alt.push(slug(seg.join("/")));
		if (!alt.some((x) => x && x === a)) e0.push("route mismatch: wanted " + wantRoute + " got " + got);
	}
	if (e0.length) {
		return { url: location.pathname + location.search, viewport: { w: vw, h: vh }, theme: document.documentElement.dataset.theme || "light",
			hard_fails: ["HF-E0 page not rendered: " + e0.join("; ")], e0, fingerprint: null };
	}

	// ---- Standing check 1: scroll and overflow -------------------------------------------------------
	const de = document.documentElement;
	const h_overflow = de.scrollWidth > de.clientWidth + 1;
	const pageScrollsV = de.scrollHeight > de.clientHeight + 1;
	// Inner scrollers that are legitimately their own container (overlays, editors, nav rails).
	const ALLOWED_SCROLLER = ".modal, .dropdown-menu, .awesomplete, .ace_editor, .ace_scroller, .ql-editor, .CodeMirror, .body-sidebar, .desk-sidebar, .sidebar-items, .standard-sidebar, .layout-side-section, [role=listbox], [role=menu], textarea";
	const scrollers = all(document, "*").filter((n) => n !== de && n !== document.body && visible(n)).map((n) => {
		const s = getComputedStyle(n);
		const v = /(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1;
		const h = /(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1;
		return v || h ? { n, v, h } : null;
	}).filter(Boolean).map((x) => ({ ...x, allowed: !!(x.n.closest && x.n.closest(ALLOWED_SCROLLER)), inMain: main.contains(x.n) || x.n.getRootNode() instanceof ShadowRoot }));
	const innerV = scrollers.filter((x) => x.v && !x.allowed && x.inMain);
	const innerH = scrollers.filter((x) => x.h && !x.allowed && x.inMain);
	const nested = innerV.filter((x) => innerV.some((y) => y !== x && y.n.contains(x.n)));
	// Clipped content: overflow hidden/clip that cuts real content (tables, charts, blocks, text) off.
	const CONTENT = "table, canvas, svg, .datatable, .chart-container, .frappe-chart, .widget, .la-card, .la-kpi";
	const clipped = all(main, "*").filter(visible).filter((n) => {
		const s = getComputedStyle(n);
		if (!/(hidden|clip)/.test(s.overflowX + s.overflowY)) return false;
		const cutX = /(hidden|clip)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 2;
		const cutY = /(hidden|clip)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2;
		if (!cutX && !cutY) return false;
		if (s.textOverflow === "ellipsis") return false; // reported separately below
		return n.matches(CONTENT) || !!n.querySelector(CONTENT);
	});
	const ellipsisNoTitle = all(main, "*").filter(visible).filter((n) => getComputedStyle(n).textOverflow === "ellipsis"
		&& n.scrollWidth > n.clientWidth + 1 && !n.getAttribute("title") && !(n.closest("[title]")));
	// HF-S3 cell level: text in a table/list/datatable cell cut off (ellipsis with a title tooltip is a designed truncation).
	const cellClipped = all(main, "td, th, .dt-cell__content, .list-row-col").filter(visible).filter((n) =>
		n.scrollWidth > n.clientWidth + 1 && !(getComputedStyle(n).textOverflow === "ellipsis" && (n.getAttribute("title") || n.closest("[title]"))));
	// HF-L2 header vs first body row alignment (head column x vs cell x within 4px): list rows and datatable.
	const misaligned = [];
	const alignPairs = (heads, cells, kind) => heads.forEach((h, i) => {
		const c = cells[i]; if (!c || !visible(h) || !visible(c)) return;
		const dx = Math.abs(rect(h).left - rect(c).left);
		if (dx > 4) misaligned.push(kind + " col " + i + " dx=" + Math.round(dx));
	});
	{
		const lh = all(main, ".list-row-head .list-row-col, .list-row-head .level-left > *").filter(visible);
		const row = all(main, ".list-row-container:not(:has(.list-row-head)) .list-row").filter(visible)[0];
		if (lh.length && row) {
			const hc = lh.filter((n) => n.matches(".list-row-col")), rc = [...row.querySelectorAll(".list-row-col")].filter(visible);
			if (hc.length !== rc.length) misaligned.push("list head has " + hc.length + " columns, first row " + rc.length);
			else alignPairs(hc, rc, "list");
		}
		const dh = all(main, ".dt-header .dt-cell--header, .dt-row-header .dt-cell").filter(visible);
		const dr = all(main, ".dt-row:not(.dt-row-header)").filter(visible)[0];
		if (dh.length && dr) alignPairs(dh.filter((n) => n.dataset.colIndex != null), [...dr.querySelectorAll(".dt-cell")].filter((c) => c.dataset.colIndex != null), "datatable");
	}
	// Sticky/fixed bars: positions after scrolling 400px, and overlaps between two pinned bars.
	const pinned = all(document, ".page-head, .navbar, [class*='sticky'], .form-tabs-list, .page-form, .list-row-head")
		.filter(visible).filter((n) => /(sticky|fixed)/.test(getComputedStyle(n).position));
	const y0 = scrollY;
	scrollTo(0, Math.min(400, de.scrollHeight));
	const pinnedAfter = pinned.map((n) => ({ n, r: rect(n) }));
	scrollTo(0, y0);
	const overlaps = [];
	pinnedAfter.forEach((a, i) => pinnedAfter.slice(i + 1).forEach((b) => {
		const ov = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
		const hov = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
		if (ov > 2 && hov > 2 && !a.n.contains(b.n) && !b.n.contains(a.n)) overlaps.push(label(a.n) + " x " + label(b.n));
	}));

	// ---- Standing check 2: lack of design -------------------------------------------------------------
	const hasStyleSheet = (root) => !!(root.querySelector && root.querySelector("style, link[rel=stylesheet]")) || (root.adoptedStyleSheets || []).length > 0;
	const blockRoots = all(main, ".custom-block-widget-box *").filter((n) => n.shadowRoot).map((n) => n.shadowRoot);
	const htmlFields = all(main, ".frappe-control[data-fieldtype='HTML']").filter(visible);
	const unstyled = [...blockRoots.map((r) => ({ root: r, kind: "block" })), ...htmlFields.map((r) => ({ root: r, kind: "html-field" }))]
		.filter(({ root, kind }) => (root.textContent || "").trim().length > 0 && !root.querySelector("[class*='la-']")
			&& !(kind === "block" && hasStyleSheet(root) && root.querySelector("[class]")));
	const bareTables = all(main, "table").filter(visible).filter((t) => !t.closest(".datatable, [class*='la-'], .form-grid, .ql-editor, .table") && !t.matches(".table, [class*='la-']"));
	const DEFAULT_CHROME = ".form-assignments, .form-tags, .liked-by, .form-shared, .form-attachments, .comment-box, .form-sidebar-stats, .list-tags";
	const defaultChrome = all(document, DEFAULT_CHROME).filter(visible).map((n) => n.className.toString().split(" ")[0]);

	// ---- Standing check 4: style consistency (token drift) --------------------------------------------
	// Resolve every custom property defined on :root / [data-theme] to computed colours and lengths; then flag
	// Happiol-owned elements whose computed colour/background/border/radius/font-size/shadow matches no token.
	const tokenNames = new Set();
	const scan = (rules) => [...(rules || [])].forEach((r) => {
		if (r.cssRules && !r.selectorText) { try { scan(r.cssRules); } catch (e) { /* cross-origin */ } }
		if (r.selectorText && /:root|\[data-theme/.test(r.selectorText)) [...r.style].forEach((p) => p.startsWith("--") && tokenNames.add(p));
	});
	[...document.styleSheets].forEach((ss) => { try { scan(ss.cssRules); } catch (e) { /* cross-origin */ } });
	const tok = { color: new Set(["rgba(0, 0, 0, 0)", "transparent"]), len: new Set(["0px"]), shadow: new Set(["none"]) };
	const sentinel = "rgb(1, 2, 3)";
	const host = document.createElement("div");
	host.style.cssText = "position:absolute;visibility:hidden;color:" + sentinel;
	const probeEl = document.createElement("div");
	host.appendChild(probeEl); document.body.appendChild(host);
	[...tokenNames].slice(0, 3000).forEach((name) => {
		probeEl.style.color = "var(" + name + ")";
		const c = getComputedStyle(probeEl).color; if (c !== sentinel) tok.color.add(c);
		probeEl.style.color = "";
		probeEl.style.paddingLeft = "var(" + name + ")";
		tok.len.add(getComputedStyle(probeEl).paddingLeft);
		probeEl.style.paddingLeft = "";
		probeEl.style.boxShadow = "var(" + name + ")";
		tok.shadow.add(getComputedStyle(probeEl).boxShadow);
		probeEl.style.boxShadow = "";
	});
	host.remove();
	const ownedEls = all(main, "*").filter((n) => (n.closest && n.closest("[class*='la-'], .frappe-control[data-fieldtype='HTML']")) || n.getRootNode() instanceof ShadowRoot)
		.filter(visible).slice(0, 800);
	const drift = [];
	if (tokenNames.size) ownedEls.forEach((n) => {
		const s = getComputedStyle(n), bad = [];
		if (!tok.color.has(s.color)) bad.push("color " + s.color);
		if (!tok.color.has(s.backgroundColor)) bad.push("bg " + s.backgroundColor);
		if (parseFloat(s.borderTopWidth) > 0 && !tok.color.has(s.borderTopColor)) bad.push("border " + s.borderTopColor);
		if (!tok.len.has(s.borderTopLeftRadius) && !/%/.test(s.borderTopLeftRadius)) bad.push("radius " + s.borderTopLeftRadius);
		if (n.childNodes.length && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && !tok.len.has(s.fontSize)) bad.push("font-size " + s.fontSize);
		if (!tok.shadow.has(s.boxShadow)) bad.push("shadow");
		if (bad.length) drift.push(label(n) + ": " + bad.join(", "));
	});

	// ---- Standing check 3: layout fingerprint (diff across screens of one page type) ---------------------
	const px = (v) => Math.round(parseFloat(v) || 0);
	const first = (sel) => all(main.closest(".page-container") || document, sel).filter(visible)[0];
	const box = (sel) => { const n = first(sel); if (!n) return null; const s = getComputedStyle(n);
		return { radius: px(s.borderTopLeftRadius), pad: px(s.paddingTop) + "/" + px(s.paddingLeft), border: px(s.borderTopWidth), shadow: s.boxShadow !== "none" }; };
	const head = first(".page-head"), primary = primaries[0], grid = all(main, "*").filter(visible).find((n) => /grid/.test(getComputedStyle(n).display));
	const mr = rect(main);
	// Page type from the visible desk page container (data-page-route / class) then the route.
	const page_type = (() => {
		const pg = [...document.querySelectorAll(".page-container")].filter(visible).sort((a, b) => area(b) - area(a))[0];
		const route = (pg && pg.getAttribute("data-page-route")) || "", cls = pg ? pg.className.toString() : "", path = location.pathname;
		if (/^\/(counter|customer|portal)\b/.test(path)) return "island";
		if (document.body.classList.contains("island-page")) return "island";
		if (/\/view\/report/.test(path) || /^Report\//.test(route)) return "report";
		if (/\/view\/(calendar|kanban|dashboard|gantt|map)/.test(path)) return "dashboard";
		if (/^List\//.test(route) || /\/view\//.test(path)) return "list";
		if (/^Workspaces?/.test(route)) return "workspace";
		if (/editable-form/.test(cls)) return /\/new(-|$)/.test(path) ? "new-form" : (window.cur_frm && cur_frm.meta && cur_frm.meta.issingle ? "settings" : "form");
		return "page";
	})();
	const fingerprint = {
		gutter_left: Math.round(mr.left), content_width: Math.round(mr.width), content_right_gap: Math.round(de.clientWidth - mr.right),
		head_height: head ? Math.round(rect(head).height) : null,
		// v16: the title is the last breadcrumb label (doc title on a form, page name elsewhere); v15: .title-text.
		title_size: (() => { const ls = all(document, ".page-head .page-title .es-breadcrumbs__label").filter(visible); const t = ls[ls.length - 1] || first(".page-head .title-text, .page-title .title-text"); return t ? px(getComputedStyle(t).fontSize) : null; })(),
		primary_pos: primary ? { right_gap: Math.round(de.clientWidth - rect(primary).right), top: Math.round(rect(primary).top + scrollY), in_head: !!primary.closest(".page-head") } : null,
		btn_height: (() => { const b = first(".page-head .primary-action, .page-head .btn, .page-head .es-button"); return b ? Math.round(rect(b).height) : null; })(),
		control_height: (() => { const c = first(".form-control"); return c ? Math.round(rect(c).height) : null; })(),
		grid_gap: grid ? getComputedStyle(grid).columnGap : null,
		body_font: getComputedStyle(main).fontSize,
		page_type,
		// width of the right rail (form sidebar / list sidebar / workspace side); 0 when none is visible
		rail_width: (() => { const r = first(".layout-side-section, .form-sidebar, .list-sidebar"); return r ? Math.round(rect(r).width) : 0; })(),
		// height of the first body row of a list or report grid (header and filter rows excluded); null when no grid
		row_height: (() => { const r = first(".list-row-container:not(:has(.list-row-head)), .dt-row:not(.dt-row-header):not(.dt-row-filter)"); return r ? Math.round(rect(r).height) : null; })(),
		section_card: box(".form-section.card-section, .form-section:not(.empty-section)"),
		cards: { frappe_card: box(".frappe-card"), widget: box(".widget"), number_card: box(".number-widget-box"), la_card: box(".la-card"), la_kpi: box(".la-kpi") },
	};

	// Performance
	const nav = performance.getEntriesByType("navigation")[0];
	// CLS = largest session window (gap < 1 s, window <= 5 s), only over shifts AFTER the current route started.
	// Route start = window.__la_probe_since (ms, performance.now() timebase; the capture script sets it right before
	// frappe.set_route) else 0 = document start (then `cls_since` says so: a hard-load value, not a route value).
	// Shifts whose sources ARE the desk frame (matches, not closest: .main-section wraps every page) (.main-section, .body-sidebar, .standard-sidebar-item) are the shell's:
	// they are reported as cls_shell (over the whole document life) and never charged to the screen. Detached source nodes count as page shifts.
	const since = Number(window.__la_probe_since) || 0;
	const SHELL = ".main-section, .body-sidebar, .standard-sidebar-item";
	const isShell = (e) => (e.sources || []).some((s) => s.node && s.node.nodeType === 1 && s.node.matches(SHELL));
	const windowed = (entries) => { let best = 0, cur = 0, start = 0, last = 0;
		for (const e of entries) {
			if (cur && (e.startTime - last >= 1000 || e.startTime - start >= 5000)) { cur = 0; }
			if (!cur) start = e.startTime;
			cur += e.value; last = e.startTime; best = Math.max(best, cur);
		}
		return best; };
	let cls = null, cls_shell = null;
	try {
		const po = new PerformanceObserver(() => {});
		po.observe({ type: "layout-shift", buffered: true });
		const ents = po.takeRecords().filter((e) => !e.hadRecentInput).sort((a, b) => a.startTime - b.startTime);
		po.disconnect();
		cls_shell = windowed(ents.filter(isShell)); // whole document life: the hard-load frame shift
		cls = windowed(ents.filter((e) => e.startTime >= since && !isShell(e)));
	} catch (e) { cls = null; cls_shell = null; }

	const big = vw >= 1024; // standing check: no horizontal page scroll at 1440 and 1024 (390 is axis 10)
	const hard_fails = [
		big && h_overflow && "HF-S1 horizontal page scroll",
		pageScrollsV && innerV.length && "HF-S2 double vertical scroll (page + " + innerV.length + " inner)",
		nested.length && "HF-S2 nested scroll containers",
		big && innerH.length && "HF-S3 horizontal scroll inside content at " + vw,
		clipped.length && "HF-S3 clipped content (" + clipped.length + ")",
		cellClipped.length && "HF-S3 clipped cell text (" + cellClipped.length + " cells)",
		misaligned.length && "HF-L2 header/cell misalignment (" + misaligned.slice(0, 4).join(", ") + ")",
		overlaps.length && "HF-S4 pinned bars overlap",
		cls != null && cls > 0.1 && "HF-S5 layout shift (largest session window, page-level) " + cls.toFixed(3),
		unstyled.length && "HF-D1 unstyled HTML block/field (" + unstyled.length + ")",
		bareTables.length && "HF-D1 bare table (" + bareTables.length + ")",
		emptyWidgets.length && "HF-D2 empty widget (" + emptyWidgets.length + ")",
		drift.length && "HF-C1 token drift (" + drift.length + " elements)",
		rawColor.length && "HF-C1 raw colour in inline style (" + rawColor.length + ")",
	].filter(Boolean);

	return {
		url: location.pathname + location.search, viewport: { w: vw, h: vh }, theme: document.documentElement.dataset.theme || "light",
		hard_fails,
		h_overflow,
		scroll: {
			page_scrolls_vertically: pageScrollsV, page_scroll_width: de.scrollWidth, page_client_width: de.clientWidth,
			inner_vertical: sample(innerV, (x) => label(x.n)), inner_horizontal: sample(innerH, (x) => label(x.n)),
			nested: sample(nested, (x) => label(x.n)), allowed_scrollers: scrollers.filter((x) => x.allowed).length,
			clipped: sample(clipped, label), clipped_cells: cellClipped.length, clipped_cell_samples: sample(cellClipped, (n) => label(n) + " | " + (n.textContent || "").trim().slice(0, 30)), misaligned_columns: misaligned.slice(0, 12), ellipsis_without_title: ellipsisNoTitle.length,
			pinned: pinnedAfter.map((p) => label(p.n) + " top=" + Math.round(p.r.top)), pinned_overlaps: overlaps,
		},
		design: {
			unstyled_blocks: sample(unstyled, (u) => u.kind + ": " + (u.root.textContent || "").trim().slice(0, 40)),
			bare_tables: bareTables.length, happiol_elements_in_main: all(main, "[class*='la-']").length,
			default_chrome_visible: [...new Set(defaultChrome)],
		},
		tokens: { defined: tokenNames.size, checked_elements: ownedEls.length, drift: drift.length, drift_samples: drift.slice(0, 12) },
		fingerprint,
		form: {
			fields_visible: controls.length, fields_editable: editable.length, fields_above_fold: aboveFold.length,
			tabs: tabs.length, sections: sections.length,
			sparse_sections: sparse, column_imbalance: imbalanced,
		},
		primary_buttons: primaries.length, primary_labels: sample(primaries, (b) => b.innerText.trim()),
		widgets: widgets.length, empty_widgets: emptyWidgets.length, empty_widget_samples: sample(emptyWidgets, label),
		inline_styles: styled.length, inline_style_samples: sample(styled, (n) => label(n) + " | " + n.getAttribute("style").slice(0, 80)),
		raw_colors: rawColor.length,
		unlabeled_controls: unlabeled.length, unlabeled_samples: sample(unlabeled, (n) => n.outerHTML.slice(0, 100)),
		small_targets: small.length, small_target_samples: sample(small, (n) => n.tagName + " " + label(n)),
		enum_like_text: [...textHits],
		largest_vertical_gap_px: Math.round(gap), dead_zone_flag: gap > vh / 4,
		content_height_px: Math.round(main.scrollHeight),
		perf: nav ? { dom_content_loaded_ms: Math.round(nav.domContentLoadedEventEnd), load_ms: Math.round(nav.loadEventEnd),
			resources: performance.getEntriesByType("resource").length, cls, cls_shell, cls_since_ms: since } : { cls, cls_shell, cls_since_ms: since },
	};
})()
