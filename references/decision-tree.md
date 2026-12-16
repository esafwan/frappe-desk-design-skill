# Build-path decision tree

Prefer the earliest rung that reaches a 3 on every rubric axis. A later rung costs build time, upgrade risk and
consistency risk; it must be justified in the spec ("rung N cannot reach 3 on axis X because ...").

## Rung 1 - native config (no code beyond JSON)

| Need | Extension point |
|------|-----------------|
| Field order, tabs, sections, columns, collapse | DocType JSON (`field_order`, Tab/Section/Column Break, `collapsible`, `collapsible_depends_on`) in `happiol/happiol/doctype/<dt>/<dt>.json`; for stock/ERPNext DocTypes: Property Setter / Custom Field fixtures |
| Show/hide by state | `depends_on`, `mandatory_depends_on`, `read_only_depends_on` |
| Labels, help | `label`, `description` (help), `placeholder` |
| List columns/filters | `in_list_view`, `in_standard_filter`, `title_field`, `show_title_field_in_link`, `sort_field`, `<dt>_list.js` `get_indicator` |
| Number card / chart / shortcut / link card | `happiol/happiol/number_card`, `dashboard_chart`, workspace JSON (`happiol/happiol/workspace/<ws>`) - use the `frappe-desk` skill (`fdesk`) for deterministic edits |
| Sidebar / dock | `happiol/happiol/sidebar`, `happiol/dock` - `frappe-desk` skill |
| Report columns/filters/summary/chart | report `.json` + `.py` (`get_columns`, `report_summary`, `chart`) |

## Rung 2 - theme (token or Frappe-literal patch)

Only for LOOK problems that are global (every list row, every number card). Never per page.
- Change or add a token in `happiol/public/tokens/la_tokens.json`, run `node happiol/frontend/scripts/gen-tokens.mjs`
  (writes `la-tokens.css`, `la_foundation.css`, `tailwind.preset.js`); `--check` must pass.
- Where Frappe already reads a variable (`--number-card-padding`, `--btn-height`, `--dt-*`, `--padding-*`),
  set the variable. Where Frappe hardcodes a literal, one unscoped rule in the "Frappe literal patches" section
  of the foundation with the Frappe file:line it patches (candidate upstream PR).
- Acceptance includes a stock ERPNext page (Sales Invoice form, an ERPNext workspace) in light and dark, since
  the change reaches it.
- Escalate to Opus before any new token or Frappe-class selector.

## Rung 3 - shared component (block / HTML field / desk Page body)

Custom content inside desk chrome, presentational or lightly interactive (links, toggles that call one API).
- 3a: use an existing builder: `la.page.kpiHtml`, `chip`, `pillHtml`, `cardHtml`, `sectionHeadHtml`,
  `tabsHtml`, `emptyHtml`, `bannerHtml`, `scopeChipHtml`, `headerHtml`, `segmentedHtml`, `filtersHtml`,
  `calloutHtml`, `tableHtml`, `stateHtml`, `skeletonHtml`, `shell` (`happiol/public/js/la_page.js`).
- 3b: missing? Add ONE builder to the shared library (and its CSS to the primitives layer), with a node test,
  then use it. Never inline new markup in a block/field/page.
- Mounted by: Custom HTML Block fixture (`happiol/fixtures/custom_html_block.json`, thin mount pattern), HTML
  field (`frm.fields_dict.<f>.$wrapper` -> renderer), desk Page (`la.page.shell`).

## Rung 4 - Vue island

Real interactivity, client state, reactive previews, multi-step builders, drag and drop.
- New island: `happiol/frontend/src/islands/<name>/index.js` (auto-registered as `happiol.<name>` by
  `vite.config.js` `islandEntries`); build `yarn build` in `happiol/frontend`.
- Mount: `frappe.ui.mount_island("happiol.<name>", el, props)` from a desk Page/form script; or a Page with
  `"type": "Frappe UI", "island": "happiol.<name>"` (no desk JS); or a DocField of fieldtype
  `Vue Component` with `options: "happiol.<name>"` (v16 `ControlVueComponent`: gets doc props, updates on dirty).
- Must use `src/ui/La*` components + generated preset utilities; pure view-model in `model.js` (node-testable).
- Overlays in shadow roots rely on Frappe's reka-ui patch (ADR 0007): keep `postinstall` patch-package line.

## Rung 5 - Studio page

A standalone app surface with its own routing/layout (Frappe v16 `frappe/studio`: Studio App, Studio Page,
Studio Component). Use for portal-like or builder-heavy surfaces outside desk chrome. Must use frappe-ui
components and Espresso/`--la-*` tokens; reusable parts become Studio Components that wrap the same `La*`
contract. Read `apps/frappe/skills/studio-app-building/SKILL.md` before building. Verify tokens load (gap G6).

## Tie-breakers

- Reuse beats bespoke even when bespoke is slightly prettier: improve the shared component instead.
- Server-rendered data shape (one whitelisted call returning a view-model) beats client math, at every rung.
- If two screens need the same thing at different rungs, build it once at the higher rung and use it in both.
- Never rebuild a stock list/form as an island to change its look; that is rung 2.
