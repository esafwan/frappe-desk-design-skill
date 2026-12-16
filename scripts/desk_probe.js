// desk_probe.js - measurable layout/consistency facts for one live Frappe desk screen.
// Run INSIDE the page; the file is one expression that returns a JSON-able object:
//   Playwright:  const probe = fs.readFileSync(PATH, "utf8"); const r = await page.evaluate(probe);
//   Browser MCP: evaluate with the file content as the function body/expression.
// Run at 1440x900 and at 390x844, after the screen settles (desk is an SPA: perf.* is the first full load only). Numbers feed rubric evidence (references/process.md §3); they never
// replace looking at the screenshot. Heuristics are conservative: a flag means "look here", not "fail".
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
	const primaries = all(document, ".page-head .btn-primary, .layout-main-section .btn-primary, .modal.show .btn-primary").filter(visible);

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

	// Performance
	const nav = performance.getEntriesByType("navigation")[0];
	let cls = null;
	try {
		const po = new PerformanceObserver(() => {});
		po.observe({ type: "layout-shift", buffered: true });
		cls = po.takeRecords().reduce((s, e) => s + (e.hadRecentInput ? 0 : e.value), 0);
		po.disconnect();
	} catch (e) { cls = null; }

	return {
		url: location.pathname + location.search, viewport: { w: vw, h: vh }, theme: document.documentElement.dataset.theme || "light",
		h_overflow: document.documentElement.scrollWidth > vw + 1,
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
			resources: performance.getEntriesByType("resource").length, cls } : { cls },
	};
})()
