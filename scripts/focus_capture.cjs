#!/usr/bin/env node
// focus_capture.cjs - keyboard focus evidence (HF-A2). The probe cannot press keys, so this Playwright helper does.
//   node scripts/focus_capture.cjs <url> <out-prefix> [--width 1440|1024|390] [--dark data-theme|os] [--host <Host header>] [--storage <state.json>] [--touch]
//   module.exports = async function focusCapture(page, outPrefix, opts) -> json   (opts: { width, dark, touch })
// Presses Tab (max 40) until the focused element (shadow roots followed) is inside the screen root (same chain as the probe's P1),
// skipping skip-links. Screenshot <out-prefix>.png (convention: after-focus-<w>[-dark].png), measures the focus indicator against the
// blurred state, and writes <out-prefix>.json { url, width, theme, targets: [{ role, sel, indicator, ring_contrast, pass }], hard_fails }.
// HF-A2 when a target has no visible indicator or its ring contrast is under 3:1. Run it from the Playwright install that has chromium:
//   PLAYWRIGHT=/path/to/node_modules/playwright node scripts/focus_capture.cjs ...
const fs = require("fs");

// Runs in the page. `mode`: "first" returns after Tab landed; "measure" takes a selector of the element to focus (or null = current).
const IN_PAGE = `(() => {
	const visible = (el) => { if (!el || !el.getClientRects().length) return false; const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0; };
	const area = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
	const deep = () => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; return a; };
	const parentOf = (n) => n.parentElement || (n.getRootNode() instanceof ShadowRoot ? n.getRootNode().host : null);
	const root = (() => {
		// a modal sheet/dialog is open: keyboard focus belongs to it (it sits outside #app), so it is the screen root for this check
		const dlg = [...document.querySelectorAll('[role=dialog][aria-modal=true], [role=dialog], dialog[open]')].filter(visible).sort((a, b) => area(b) - area(a))[0]; if (dlg) return dlg;
		const lm = [...document.querySelectorAll(".layout-main-section")].filter(visible).sort((a, b) => area(b) - area(a))[0]; if (lm) return lm;
		const app = document.querySelector("#app"); if (app && visible(app) && [...app.children].some(visible)) return app;
		for (const sel of ["main.la-guest__card", ".la-guest__card", ".page-content-wrapper"]) { const n = [...document.querySelectorAll(sel)].filter(visible)[0]; if (n) return n; }
		return document.body;
	})();
	const inRoot = (el) => { for (let n = el; n; n = parentOf(n)) if (n === root) return true; return false; };
	const cssPath = (el) => (el.tagName || "").toLowerCase() + (el.id ? "#" + el.id : "") + (el.classList && el.classList.length ? "." + [...el.classList].slice(0, 2).join(".") : "");
	const isSkip = (el) => /skip/i.test((el.className || "") + " " + (el.id || "")) || (el.tagName === "A" && /^#/.test(el.getAttribute("href") || "") && /^skip\\b/i.test((el.textContent || "").trim()));
	const parse = (str) => { const m = /rgba?\\(\\s*([\\d.]+)[\\s,]+([\\d.]+)[\\s,]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+))?/.exec(str); if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
		try { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = "#010203"; c.fillStyle = str; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; } catch (e) { return null; } };
	const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
	const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
	const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
	const over = (t, b) => [t[0] * t[3] + b[0] * (1 - t[3]), t[1] * t[3] + b[1] * (1 - t[3]), t[2] * t[3] + b[2] * (1 - t[3]), 1];
	const bgUnder = (el) => { const layers = []; for (let n = parentOf(el); n; n = parentOf(n)) { const s = getComputedStyle(n); const c = parse(s.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } } let b = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) b = over(layers[i], b); return b; };
	const snap = (el) => { const s = getComputedStyle(el); return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, boxShadow: s.boxShadow, borderColor: s.borderTopColor, backgroundColor: s.backgroundColor }; };
	const shadowColor = (bs) => { const m = /(rgba?\\([^)]*\\)|color\\([^)]*\\))/.exec(bs); return m ? m[1] : null; };
	window.__fc = {
		root: () => cssPath(root),
		// Tab target: is the active element inside the root and not a skip link?
		check: () => { const a = deep(); return a && a !== document.body && inRoot(a) && !isSkip(a) ? cssPath(a) : null; },
		active: () => { const a = deep(); return a && a !== document.body ? cssPath(a) : null; },
		primary: (touch) => {
			if (!touch) { const p = [...document.querySelectorAll(".page-head .primary-action")].filter(visible)[0]; return p || null; }
			const bs = [...root.querySelectorAll("button, [role=button]")].filter(visible).sort((a, b) => area(b) - area(a)); return bs[0] || null;
		},
		measure: (el) => {
			const on = snap(el), ring = el.matches(":focus-visible") || el === deep();
			el.blur(); const off = snap(el); el.focus({ focusVisible: true });
			const outlineOn = on.outlineStyle !== "none" && parseFloat(on.outlineWidth) >= 2;
			const shadowChanged = on.boxShadow !== off.boxShadow && on.boxShadow !== "none";
			const borderChanged = on.borderColor !== off.borderColor;
			const indicator = outlineOn || shadowChanged || borderChanged;
			let col = outlineOn ? on.outlineColor : shadowChanged ? shadowColor(on.boxShadow) : borderChanged ? on.borderColor : null;
			let rc = null;
			if (indicator && col) { const c = parse(col), bg = bgUnder(el); if (c) rc = Math.round(ratio(over(c, bg), bg) * 100) / 100; }
			return { sel: cssPath(el), indicator, via: outlineOn ? "outline" : shadowChanged ? "box-shadow" : borderChanged ? "border" : null, ring_contrast: rc, focus_visible: ring, on, off };
		},
	};
})()`;

module.exports = async function focusCapture(page, outPrefix, opts = {}) {
	const width = opts.width || page.viewportSize().width;
	await page.evaluate(IN_PAGE);
	let first = null;
	for (let i = 0; i < 40; i++) {
		await page.keyboard.press("Tab");
		if (await page.evaluate(() => window.__fc.check())) { first = true; break; }
	}
	const targets = [], hard_fails = [];
	const judge = (role, m) => { const pass = !!(m.indicator && m.ring_contrast != null && m.ring_contrast >= 3);
		targets.push({ role, sel: m.sel, indicator: m.indicator, via: m.via, ring_contrast: m.ring_contrast, pass });
		if (!pass) hard_fails.push("HF-A2 no visible focus indicator: " + m.sel + (m.indicator ? " (ring contrast " + m.ring_contrast + ":1, need 3:1)" : "")); };
	if (first) {
		await page.screenshot({ path: outPrefix + ".png" });
		const m = await page.evaluate(() => { const a = document.activeElement; let d = a; while (d && d.shadowRoot && d.shadowRoot.activeElement) d = d.shadowRoot.activeElement; return window.__fc.measure(d); });
		judge("first-control", m);
	} else {
		await page.screenshot({ path: outPrefix + ".png" });
		hard_fails.push("HF-A2 no visible focus indicator: no focusable control inside the screen root after 40 Tab presses");
		targets.push({ role: "first-control", sel: null, indicator: false, ring_contrast: null, pass: false });
	}
	const touch = typeof opts.touch === "boolean" ? opts.touch : await page.evaluate(() => /^\/(counter|in|r|m|o|visit|app[-_]member)(\/|$)/.test(location.pathname) || /^\/api\/method\/happiol\.unsubscribe/.test(location.pathname) || !!document.querySelector("body.la-guest"));
	const pm = await page.evaluate((touch) => { const el = window.__fc.primary(touch); if (!el) return null; el.focus({ focusVisible: true }); return window.__fc.measure(el); }, touch);
	if (pm) judge("primary", pm);
	const theme = opts.dark === "os" ? "dark-os" : opts.dark === "data-theme" ? "dark-data-theme" : "light";
	const out = { url: page.url(), width, theme, root: await page.evaluate(() => window.__fc.root()), targets, hard_fails };
	require("fs").writeFileSync(outPrefix + ".json", JSON.stringify(out, null, 2));
	return out;
};

if (require.main === module) {
	const a = process.argv.slice(2), pos = [], o = {};
	for (let i = 0; i < a.length; i++) { if (a[i].startsWith("--")) { const k = a[i].slice(2); o[k] = (a[i + 1] && !a[i + 1].startsWith("--")) ? a[++i] : true; } else pos.push(a[i]); }
	if (pos.length < 2) { console.error("usage: node focus_capture.cjs <url> <out-prefix> [--width 1440|1024|390] [--dark data-theme|os] [--host <Host>] [--storage <state.json>] [--touch]"); process.exit(2); }
	const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
	(async () => {
		const width = Number(o.width) || 1440, height = { 1440: 900, 1024: 768, 390: 844 }[width] || 900;
		const b = await chromium.launch();
		const ctx = await b.newContext({ viewport: { width, height }, colorScheme: o.dark === "os" ? "dark" : "light",
			...(o.host ? { extraHTTPHeaders: { Host: String(o.host) } } : {}), ...(o.storage ? { storageState: String(o.storage) } : {}) });
		const page = await ctx.newPage();
		await page.goto(pos[0], { waitUntil: "networkidle" }).catch(() => page.goto(pos[0]));
		await page.waitForTimeout(1500);
		if (o.dark === "data-theme") { await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; }); await page.waitForTimeout(300); }
		const r = await module.exports(page, pos[1], { width, dark: o.dark, touch: o.touch === true ? true : undefined });
		console.log(JSON.stringify(r, null, 2));
		await b.close();
		process.exit(r.hard_fails.length ? 1 : 0);
	})().catch((e) => { console.error(e); process.exit(2); });
}
