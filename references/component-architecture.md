# Central component architecture

Investigated on `origin/integration/master-2` @ 18ba65bae (2026-12-16) and Frappe v16 master
(`~/frappe/masters/v16/apps/frappe`). Paths are repo-relative to the happiol app repo
(`~/Code/LoyalArrow/repos/loyal-arrow`; app package `happiol/`). Re-verify before relying on a line.

## The chain (one source of truth per layer)

```
L0 Frappe Espresso vars (--surface-*, --ink-*, --outline-*, --radius-*, --spacing)    owned by Frappe
L1 happiol/public/tokens/la_tokens.json                                               ONLY place a value is written
     | node happiol/frontend/scripts/gen-tokens.mjs  (--check fails on drift)
L2 happiol/public/css/la-tokens.css      alias-only --la-* = var()/calc()/color-mix() of L0 (desk + web)
   happiol/public/css/la_foundation.css  LA-own scale, light/dark pairs, Frappe literal patches
   happiol/frontend/tailwind.preset.js   same tokens as Tailwind utilities for islands
L3 render library
   CSS primitives: happiol/public/css/surfaces/la_primitives.css (.la-card, .la-pill, .la-btn, .la-input,
                   .la-empty, .la-table, .la-tabs, .la-section-head ...), all under body[data-la-scope];
                   .la-kpi is styled in 4 files (la_numbercards, la_numbercards_late2, la_report_kpi, la_block_wp_system)
   JS builders:    happiol/public/js/la_page.js  -> window.la.page.* (pure HTML strings, node-importable, esc sink)
                   happiol/public/js/la_desk.js  -> la.esc, la.pill, tier names, chart guard
                   happiol/public/js/la_format.js, la_org_format.js (la.orgFormat number/date), la_money.js
                   happiol/public/js/la_chart_style.js (la.chart.*)
   Vue components: happiol/frontend/src/ui/LaKpi, LaEmpty, LaSkeleton, LaBadge, LaSectionHead
L4 surfaces
   Custom HTML Block  happiol/fixtures/custom_html_block.json (thin mounts) -> renderer modules
                      (usage_banner.js, la_home_blocks.js ...) loaded with frappe.require
   HTML field         doctype .js -> frm.fields_dict.<f>.$wrapper -> renderer (member_island.js, settings/island.js)
   Desk Page          happiol/happiol/page/<p>/<p>.js -> la.page.shell(page, ...)
   Vue island         happiol/frontend/src/islands/<name>/index.js -> happiol.<name>
                      (dashboard -> Page loyalty-dashboard, member360 -> Page member-profile, "type": "Frappe UI")
   Embedded Huf builder  la_journey_builder/theme.js maps desk tokens -> Huf's closed theme token set
   Studio page        frappe/studio (v16): frappe-ui + Espresso tokens
```

Loaded globally by `happiol/hooks.py`: `app_include_css` (la-tokens + 42 surface/page files), `app_include_js`
(la_desk, la_org_format, la_page, la_page_forms, la_report_*, la_format, la_chart_style);
`web_include_css` = la-tokens + la_login. Dark mode: Frappe flips `data-theme` on `<html>`; tokens follow;
islands observe it (`ui/island/theme.js`).

Guards that already exist: `gen-tokens.mjs --check`, `tests/test_ds1_tokens_static.py`,
`tests/test_u13_no_raw_color_pure.py` (+ `tests/GATE_RAW_COLOR_ALLOW.txt`), `test_u13_token_contrast_pure.py`.

## Frappe v16 runtime facts that shape the design

- Custom HTML Block renders in an open shadow root via `frappe.create_shadow_element` (`frappe/public/js/frappe/dom.js`):
  only `desk.bundle.css` is linked inside; `<style>`/`<script>` in html are stripped; `script` runs with
  `root_element`. **App CSS (`app_include_css`) does not reach inside; CSS custom properties do inherit.**
- `frappe.ui.mount_island(name, el, props)` (`ui/island/loader.js`) resolves islands through assets.json
  (ADR 0014); one build per app with a shared vendor chunk (ADR 0002); one island stylesheet per app (ADR 0004).
- DocField fieldtype `Vue Component` (`form/controls/vue_component.js`): mounts island `df.options` in a form,
  updates props on doc dirty (debounced 300ms), unmounts on teardown.
- Desk charts and number cards can draw via the frappe-ui charts island: `frappe.ui.chart(el, config)`
  (ADR 0016); classic frappe-charts remain while System Settings `use_classic_charts` is on.
- Studio (`frappe/studio`): Studio App/Page/Component DocTypes; pages are frappe-ui + Tailwind + Espresso.

## Rules for every surface

1. A value (colour, size, radius, weight, shadow, duration) exists only in `la_tokens.json`.
2. A concept has one component: KPI, pill/chip, empty state, skeleton, banner, section head, table, card, tabs.
   The JS builder and the Vue component share the class contract (`.la-kpi__label/__value/__caption`) and the
   same props names, so a block and an island render pixel-identical.
3. Surfaces never carry markup design: blocks/fields/pages call a renderer; renderers call builders.
4. All dynamic text goes through one `esc` sink; all numbers/dates through `la.orgFormat`.
5. Data arrives as a server view-model from one whitelisted, role-filtered call; no client math or masking.
6. No `style=`/`.style.` writes in JS except `setProperty('--*')`; no `!important`; no hex/px outside L2.

## Gaps (propose; each is a candidate work package, Opus to sequence)

| # | Gap (evidence) | Proposal | Where it goes |
|---|----------------|----------|---------------|
| G1 | Blocks cannot see app CSS (shadow root). `la_home_blocks.js` ships its own ~20-line `<style>` with `.la-island`, `.la-pill` copies (drift risk) | One generated `la_blocks.css` = primitives subset; one helper `happiol.ui.adopt(root_element)` that adopts it as a constructable stylesheet (`root.adoptedStyleSheets`), cached once per page. Every block script calls it first. Delete per-block styles | `happiol/public/js/la_ui/adopt.js`; CSS generated from `la_primitives.css` by `gen-tokens.mjs` (or a sibling build step) |
| G2 | 43 included CSS files incl. `*_late.css`, `*_late2.css` ordered by hooks to win the cascade; `body[data-la-scope]` gate in 38 CSS files (set by `la_desk.js` on Happiol routes only, so primitives never apply in shadow roots or on non-Happiol routes); `.la-kpi` styled in 4 files | Consolidate into `@layer la.foundation, la.primitives, la.surfaces, la.patches`; merge `_late*` away; one `.la-kpi` definition; drop the scope gate for `.la-*` classes (they are namespaced already) per FOUNDATION_PLAN | `happiol/public/css/` + `hooks.py` include list |
| G3 | Duplicated helpers: `esc`/`pill` re-implemented in `member_island.js`, `settings/island.js`, `la_desk.js`, `la_page.js` | One `la.ui` namespace re-exporting `la.page` builders + `la.esc`; renderers import it, fallbacks deleted | `happiol/public/js/la_page.js` (keep file name; it is already global) |
| G4 | No component registry: nobody can list "which screens use the KPI component" | `la.ui.registry`: `{name: {builder, vue, css, users:[screen slugs]}}` as `happiol/public/js/la_ui/registry.json`, plus a gallery desk Page `happiol-ui-gallery` (admin only) rendering every component in all states, light/dark | `happiol/public/js/la_ui/`, `happiol/happiol/page/happiol_ui_gallery/` |
| G5 | ~60 HTML fields, ~19 `$wrapper.html(` sites with page-local markup; 17 JS files with `style="` | Route each through a renderer + builders; interactive ones move to `Vue Component` fields | per-DocType `.js`; new builders in `la_page.js` |
| G6 | Studio pages may not load `--la-*` (web pages get `web_include_css`; Studio runtime unverified) | Verify; if missing, ship `la-tokens.css` as a Studio Page Resource or app-level include; Studio Components wrap La* contract | `happiol/studio/` (new, when first Studio page is approved) |
| G7 | Island Vue components (5) cover fewer concepts than `la.page` builders (~20) | Parity list; add LaPill, LaTable, LaBanner, LaCallout, LaTabs mirroring builder contracts; snapshot test comparing builder HTML classes with component render | `happiol/frontend/src/ui/` |
| G8 | Charts split between frappe-charts + `la_chart_style.js` patching and island charts | Target `frappe.ui.chart` with `--la-chart-*` palette for new work; keep the guard until classic charts are off | `la_chart_style.js`, report `.py` chart configs |
| G9 | `docs/DESIGN_SYSTEM.md` still documents `la_theme.css` and the scope gate as the design, and FOUNDATION_PLAN targets removing both; agents read conflicting truths | Rewrite as the living component catalogue generated from the registry (G4) | `docs/DESIGN_SYSTEM.md` |

## Adding a shared component (procedure)

1. Opus approves the need (escalation: new component). Check registry/gallery first: extend beats add.
2. Builder in `la_page.js` (pure, escaped, node test in `happiol/tests/` or `public/js/**/__tests__`).
3. CSS in `la_primitives.css` using tokens only; included in the block stylesheet (G1).
4. Vue twin in `frontend/src/ui/La<Name>.vue` with the same class contract and props.
5. Registry entry + gallery state (default, empty, loading, error, long text, dark, 390px).
6. Screenshot the gallery before/after; then migrate users one PR at a time.
