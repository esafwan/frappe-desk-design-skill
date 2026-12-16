// fingerprint_diff.cjs - standing check 3 (layout consistency) and the native-vs-custom part of check 4.
// Compares the `fingerprint` of desk_probe.js outputs for screens of ONE page type against that type's
// baseline (the approved reference screen), at the same viewport.
//   node scripts/fingerprint_diff.cjs <baseline-probe.json> <probe.json> [<probe.json> ...]
// Baselines live in docs/ui-program/baselines/<page-type>-<width>.json (a copy of the reference screen's probe).
// Exit 1 when any screen deviates beyond tolerance (HF-L1) or a custom card differs from the native card (HF-C2).
"use strict";
const fs = require("fs");

const TOL = { gutter_left: 4, content_width: 8, content_right_gap: 8, head_height: 4, title_size: 0, btn_height: 1, control_height: 1, row_height: 2, rail_width: 8 };
const read = (f) => { const j = JSON.parse(fs.readFileSync(f, "utf8")); return j.fingerprint ? j : { fingerprint: j, viewport: {} }; };

function diffScreen(base, cur) {
	const out = [], b = base.fingerprint, c = cur.fingerprint;
	for (const [k, t] of Object.entries(TOL)) {
		if (b[k] == null || c[k] == null) continue;
		if (Math.abs(b[k] - c[k]) > t) out.push(`${k}: ${c[k]} vs baseline ${b[k]} (tol ${t})`);
	}
	for (const k of ["grid_gap", "body_font"]) if (b[k] != null && c[k] != null && b[k] !== c[k]) out.push(`${k}: ${c[k]} vs baseline ${b[k]}`);
	if (b.primary_pos && c.primary_pos) {
		if (b.primary_pos.in_head !== c.primary_pos.in_head) out.push(`primary action ${c.primary_pos.in_head ? "in" : "not in"} page head (baseline ${b.primary_pos.in_head ? "in" : "not in"})`);
		if (Math.abs(b.primary_pos.right_gap - c.primary_pos.right_gap) > 8) out.push(`primary right gap ${c.primary_pos.right_gap} vs ${b.primary_pos.right_gap}`);
	} else if (!!b.primary_pos !== !!c.primary_pos) out.push(`primary action ${c.primary_pos ? "present" : "missing"} (baseline ${b.primary_pos ? "present" : "missing"})`);
	for (const [kind, bc] of Object.entries(b.cards || {})) {
		const cc = (c.cards || {})[kind];
		if (!bc || !cc) continue;
		for (const p of ["radius", "pad", "border", "shadow"]) if (bc[p] !== cc[p]) out.push(`card ${kind}.${p}: ${cc[p]} vs baseline ${bc[p]}`);
	}
	const bs = b.section_card, cs = c.section_card;
	if (bs && cs) for (const p of ["radius", "pad", "border", "shadow"]) if (bs[p] !== cs[p]) out.push(`section_card.${p}: ${cs[p]} vs baseline ${bs[p]}`);
	return out;
}

// Custom surfaces must be indistinguishable from native ones on the same screen.
function nativeVsCustom(cur) {
	const cards = cur.fingerprint.cards || {}, out = [];
	const native = cards.frappe_card || cards.widget || cards.number_card;
	for (const kind of ["la_card", "la_kpi"]) {
		const c = cards[kind];
		if (!native || !c) continue;
		for (const p of ["radius", "border", "shadow"]) if (native[p] !== c[p]) out.push(`${kind}.${p} ${c[p]} differs from native card ${native[p]}`);
	}
	return out;
}

const [baseFile, ...files] = process.argv.slice(2);
if (!baseFile || !files.length) { console.error("usage: fingerprint_diff.cjs <baseline.json> <probe.json>..."); process.exit(2); }
const base = read(baseFile);
let failed = false;
for (const f of files) {
	const cur = read(f);
	if (base.viewport.w && cur.viewport.w && base.viewport.w !== cur.viewport.w) { console.error(`${f}: viewport ${cur.viewport.w} != baseline ${base.viewport.w}`); process.exit(2); }
	if (base.fingerprint.page_type && cur.fingerprint.page_type && base.fingerprint.page_type !== cur.fingerprint.page_type) { console.error(`${f}: page_type ${cur.fingerprint.page_type} != baseline ${base.fingerprint.page_type}`); process.exit(2); }
	const l = diffScreen(base, cur).map((s) => "HF-L1 " + s), c = nativeVsCustom(cur).map((s) => "HF-C2 " + s);
	const all = [...l, ...c];
	failed = failed || all.length > 0;
	console.log(`${all.length ? "FAIL" : "OK  "} ${f}`);
	all.forEach((s) => console.log("     " + s));
}
process.exit(failed ? 1 : 0);
