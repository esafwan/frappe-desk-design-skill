---
name: frappe-desk-design
description: Product-designer method for planning, judging, architecting and verifying every Frappe v16 desk surface (worked example: the Happiol loyalty app) - workspace, number cards, charts, shortcuts, list view, report view, form (tabs/sections/columns), dashboard, settings page, desk Page, Custom HTML Block, HTML field, Vue island, Studio page. Screenshot-first critique, a scored 15-axis rubric with a hard pass bar and scripted hard-fail standing checks (scroll/overflow, lack of design, layout consistency, token/style drift), IA and field-relevance rules, a build-path decision tree (native -> theme -> shared block/field component -> island -> Studio) and a one-central-component architecture. Use for any UI review, redesign plan, screen verdict, design spec, worker brief or before/after verification in any Frappe desk UI program. Keywords: frappe, desk, desk design, UI review, verdict, rubric, IA, form layout, list view, workspace, custom html block, island, studio, design system, before/after.
---

# Frappe desk design

Generic method for any Frappe v16 app. "Happiol" (a loyalty app) is the worked example used in the references; swap in your own app, tokens and paths.

The bar: a store owner who uses Stripe, Notion, Linear, Asana or Monday opens a Happiol screen and it feels
calmer, clearer and faster than those. Default Frappe form/list/workspace look is a starting material, never
an acceptable end state. Zero tolerance for: bad IA, irrelevant fields, dead space, imbalance, unwanted chrome,
missing states, inconsistent styling. "Good enough for an ERP" is a FAIL.

Roles (from `docs/ui-program/PROGRAM.md`): Opus plans, judges, specs and verifies; Sonnet executes. Opus never
lowers the bar to unblock a worker; it changes the plan. This skill is used by both: Opus runs the method,
Sonnet follows the brief and the checklists.

## The loop (never skip a step, never reorder)

1. **See** - capture the REAL screen first (seeded data, then empty state). No critique from code or memory.
   Protocol: `references/process.md` §1 (bench, viewports 1440/1024/390, light + dark, file names).
2. **Critique** - structured: what is the job of this screen, who uses it, how often, what is on it that should
   not be, what is missing, where the eye lands first. Run `scripts/desk_probe.js` for measurable facts.
3. **Score** - the 15-axis rubric below, plus the standing checks (hard fails). Write the before score. Every axis gets evidence (a region of the
   screenshot or a probe number), never an adjective alone.
4. **IA plan** - field relevance triage (must / good / drop), grouping, ordering, tabs/sections/columns,
   primary action, states. Surface rules: `references/surface-rules.md`. Builder, config, settings or wizard screens: also run `references/config-builder-ux.md`.
5. **Decide the build path** - decision tree below; architecture: `references/component-architecture.md`.
6. **Build spec** - a Sonnet worker brief (`references/templates.md` §4): exact files, exact components,
   acceptance = target scores + probe thresholds + screenshots.
7. **Verify** - after-screenshots in the same states and viewports, probe again (`hard_fails` must be empty),
   diff the layout fingerprint against the page-type baseline (`scripts/fingerprint_diff.cjs`), re-score. Reviewer uses the
   checklist (`references/templates.md` §3). Below the bar -> back to 4 or 6. Iterate until PASS.
8. **Record** - verdict in `docs/ui-program/verdicts/<area>.md`, evidence in
   `artifacts/ui-program/<area>/<screen>/` (`references/templates.md` §1-2).

## Rubric (0-3 per axis, 15 axes, max 45)

| # | Axis | 3 = ship | 0-1 = fail signal |
|---|------|----------|-------------------|
| 1 | IA | Grouping matches the user's mental model and task order; one obvious place for each thing | Grouped by data model / DocType order; things hunted for |
| 2 | Field relevance (80/20) | Above the fold = the 20% used 80% of the time; good-to-have collapsed; drop removed | Every DocType field shown; system fields visible |
| 3 | Primary action clarity | One primary action, top-right or end of flow, verb + object ("Add member") | Zero or several equal primaries; "Save" as the only verb on a workflow doc |
| 4 | Intuition / learnability | New user completes the job without docs; labels are business words | Jargon, enum codes, IDs as labels, hidden required steps |
| 5 | Help text + empty states | Every non-obvious field has one-line help; every empty view says why + one action | Blank tables, "No data", help that repeats the label |
| 6 | Density + whitespace balance | Even rhythm, no dead zones, columns balanced, nothing cramped | Half-empty column, giant gaps, wall of fields, orphan field in a section |
| 7 | Visual hierarchy + polish | Eye lands on the most important thing; clear type ladder, alignment, emphasis; dark mode equal quality | Everything same weight, misaligned edges, weak contrast of emphasis |
| 8 | KISS | Nothing on screen without a job; no duplicated info or controls | Duplicate KPIs, decorative widgets, two ways to do one thing on one screen |
| 9 | Accessibility | AA contrast both themes, labels, focus visible, no colour-only status, 24px+ targets | Unlabeled icons, grey-on-grey, status by colour only |
| 10 | Mobile / narrow (390px) | Single column, no horizontal page scroll, primary action reachable | Overflow, clipped tables, 3 columns squeezed |
| 11 | Performance | First useful paint < 1.5s on bench, no layout shift, skeletons not spinners | Waterfall of calls, blank then jump, N+1 blocks |
| 12 | Scroll + overflow | One predictable scroll container; no horizontal page scroll at 1440/1024; nothing clipped; sticky bars behave; no jump | Double/nested scrollbars, clipped table/chart/block, sticky bars overlapping |
| 13 | Design completeness | Every region is designed: no raw default Frappe look, styled blocks/HTML fields, designed empty/loading/error | Stock form/list untouched, unstyled HTML block, bare table, missing states |
| 14 | Layout consistency | Grid, gutters, header, primary-action placement identical to the page-type baseline | Different gutter/width/header/CTA position from sibling screens |
| 15 | Style consistency | Tokens only (colour, type, radius, shadow, icons); custom block/field/island/Studio indistinguishable from native | Token drift, raw hex/px, custom card unlike native card |

**Pass bar (all must hold):** zero hard fails; no axis below 2; total >= 39/45; axes 1, 2, 3, 12, 13, 14 and 15
at 3. Anything else is FAIL with a named next step. Anchors and measurements: `references/process.md` §3.

**Standing checks = hard fails** (`docs/ui-program/PROGRAM.md` "Standing checks"; any one blocks PASS whatever
the score; recorded on every verdict and every after-check; codes from `scripts/desk_probe.js` `hard_fails` and
`scripts/fingerprint_diff.cjs`, full list `references/process.md` §4):
- **Scroll (HF-S1..S5)**: horizontal page scroll at 1440 or 1024; double or nested vertical scrollers; horizontal
  scroll or clipping inside content (tables, charts, blocks); pinned bars overlapping; layout shift > 0.1.
- **Lack of design (HF-D1..D3)**: unstyled HTML block/field or bare table; empty widget or a fetching region with
  no designed empty/loading state; a screen left in raw default Frappe look (reviewer judgment on screenshot).
- **Layout consistency (HF-L1)**: fingerprint deviates from the page-type baseline beyond tolerance.
- **Style consistency (HF-C1..C2)**: token drift or raw colour in Happiol-owned DOM; a custom card/KPI whose
  radius/border/shadow differs from the native card on the same screen.
A probe flag judged a false positive needs a screenshot and a one-line reason in the verdict; Opus signs it off.

## Field relevance triage (forms, lists, reports, workspaces)

For every field/column/card ask: how often is it read or written, by whom, at which step?
- **Must-have** - used in most visits or needed to complete the job. Above the fold, first tab.
- **Good-to-have** - occasional, power users, audit. Collapsed section, later tab, or the sidebar/"More".
- **Drop** - system internals, duplicates, never-set, derivable. `hidden: 1` / remove from view / delete.
Above-the-fold budget at 1440x900: forms <= 8 must-have inputs, lists <= 6 columns, workspaces <= 5 KPIs.
When in doubt, move it down, not up. Every field that stays earns its place in the verdict table.

## Build-path decision tree (prefer the earliest rung that reaches a 3)

```
Can stock Frappe do it with config? (field order, sections, depends_on, list settings, number card, chart,
  shortcut, report columns, workspace layout)                                         -> 1 NATIVE CONFIG
 no / still below 3 because of LOOK only?  -> token or Frappe-literal patch in the
   foundation layer (la_tokens.json -> gen-tokens; never per-page CSS)                -> 2 THEME
 needs custom content inside desk chrome (status panel, KPI strip, callout, preview)?
   -> exists in la.page.* / la.ui registry?  use it                                  -> 3a SHARED COMPONENT
   -> not yet: add ONE component to the shared library, then use it                  -> 3b NEW SHARED COMPONENT
   rendered via: Custom HTML Block (workspace) | HTML field (form) | desk Page body
 needs real interactivity / state / reactivity (builders, editors, multi-step, live preview)?
   -> Vue island (frontend/src/islands/<name>) mounted by mount_island,
      a "Frappe UI" Page, or a "Vue Component" field                                 -> 4 ISLAND
 a whole standalone app surface (portal-like, own routing, drag-drop layout)?        -> 5 STUDIO PAGE
```
Rules: never fork a stock view to restyle it (rung 2 instead); never write a one-off block/field markup
(rung 3b first); an island must import shared `src/ui/La*` components and the generated preset; any rung
>= 3 must state in the spec why the lower rung cannot reach a 3. Details: `references/decision-tree.md`.

## Central component architecture (one look everywhere)

One chain, no parallel systems:
`Frappe Espresso vars -> la_tokens.json -> gen-tokens.mjs -> la-tokens.css + la_foundation.css + tailwind.preset.js`
`-> shared render library (la.page.* builders + .la-* primitives CSS; La* Vue components mirror the same contract)`
`-> surfaces (Custom HTML Block thin mount | HTML field | desk Page | island | Studio)`.

Hard rules: tokens only (no hex, px, numeric weights/radii outside generated files); one component per concept
(one KPI, one pill, one empty state, one table); a block/field/page renders through the library, never its
own markup + `<style>`; dark mode inherited from `[data-theme]` only. Known gaps to close (shadow-root CSS for
blocks, `_late*` CSS files, duplicated `esc/pill`, HTML-field markup, Studio token loading) and where new
shared code goes: `references/component-architecture.md`.

## Surface quick rules (full rules: `references/surface-rules.md`)

- **Form**: job-first first tab; 2 columns max for inputs (3 only for read-only summaries); a section has >= 3
  fields or a strong semantic reason; tabs only when > ~20 visible fields or distinct jobs/roles, max 5;
  good-to-have in collapsible sections; progressive disclosure via `depends_on`; no orphan field; read-only
  computed facts go to a summary strip, not disabled inputs.
- **List**: title + status indicator + 2-4 decision columns; standard filters <= 3, the rest via saved views;
  meaningful bulk actions only; row opens the record; empty list = why + create action.
- **Report**: filters in one row, defaults that return useful data, KPI summary row above, table fills its
  card, chart only when a trend/comparison matters, no clipped axes.
- **Workspace**: hero KPI band (3-5, one row) -> needs-attention -> primary actions (create/do) -> links;
  no empty cards, no link dumps, no more than 2 charts, nothing a user cannot act on.
- **Settings**: grouped by outcome ("Messaging", "Earning") not by field type; each group says what it changes;
  safe defaults; dangerous switches isolated with consequence text; show current state before controls.
- **Dashboard / desk Page**: one question per page, answer first (KPIs), then why (chart), then what (table/
  actions); page shell `la.page.shell` or the island page; max width token.

## Copy (full rules: `references/copy-rules.md`)

Sentence case, business words, verbs on buttons, no enum codes or DocType names as UI text, numbers formatted by
`la.orgFormat`. Empty state = what this is + why it is empty + one action. Help text = consequence or example,
never a restatement of the label. All strings through `__()`.

## Escalation (workers -> Opus)

Escalate on: design ambiguity, any rubric axis that cannot reach 3 within the chosen build rung, a reviewer
REJECT twice, a blocker > 10 minutes, a need for a new token or a new shared component, any change to a
stock Frappe class selector. Format: `references/templates.md` §5.

## Global desk theme and sidebar (load the reference before touching either)

- Whole-desk look (tokens, Quiet Ledger, anti-slop rg checks, fonts, contrast, shadow-root limits): `references/desk-theme-css.md`.
- Rail/dock and sidebar (Floating default, first-paint reserve, Flow hidden, sidebar JSON, active-row hook): `references/desk-sidebar-rail.md`.
- Any form (fill the form worksheet first, then DOM map, tokens, build path, checklist): `references/desk-form-design.md`.
- Hard rules: change tokens before selectors; probe every selector on the live DOM first; never hand-edit generated
  `la-tokens.css` / `la_foundation.css` / `la-theme-tokens.css` (edit `la_tokens.json` or `gen-tokens.mjs`, regenerate);
  accent only on primary button, links, focus ring, checkbox/radio.

## References (load on demand)

| File | Load when |
|------|-----------|
| `references/desk-theme-css.md` | Any global desk CSS or token change, theme work, anti-slop check |
| `references/desk-sidebar-rail.md` | Any dock/rail, sidebar row, sidebar JSON or active-row change |
| `references/desk-form-design.md` | Designing or styling ANY form (DocType, Single settings, dialog, web form, island, grid): worksheet + brief, DOM map, tokens, build path, checklist |
| `references/process.md` | Capturing screenshots, scoring, measuring each axis, iterating |
| `references/surface-rules.md` | Planning any specific surface's IA/layout |
| `references/config-builder-ux.md` | Judging builder / config / settings / wizard / gallery-to-builder screens: why-help, IA tiers, lifecycle, states, decision-readiness score + worksheet |
| `references/decision-tree.md` | Choosing the build path, extension points per rung |
| `references/component-architecture.md` | Any build at rung 2+, adding a shared component, closing gaps |
| `references/templates.md` | Writing a verdict, evidence, review, worker brief or escalation |
| `references/anti-patterns.md` | Critiquing; naming what is wrong fast |
| `references/benchmarks.md` | Looking for the better pattern (Stripe, Notion, Linear, Asana, Monday, Attio) |
| `references/copy-rules.md` | Labels, help text, empty states, errors, buttons |
| `references/research/0N-*.md` | Sourced vendor/Frappe research behind the rules (Stripe, Notion/Linear/Attio, Asana/Monday, loyalty CRMs, form practice, v16 desk limits); open one file when you need the citation |
| `scripts/desk_probe.js` | Measuring a live screen (run in the page via Playwright/browser evaluate): rubric facts, `hard_fails`, scroll/design/token/fingerprint sections |
| `scripts/fingerprint_diff.cjs` | Layout consistency: compare screens of one page type against `docs/ui-program/baselines/<page-type>-<width>.json` |
| `scripts/after_check.sh` | Last step of every lane: evidence guard (identical/byte-duplicate PNGs, missing cells per profile, dark not applied, HF-E0/route/expect, focus capture, `meta.json` integrity, stale befores, dirty tree); `--profile desk|touch`, `--no-before`, `--strict` (opt-in until the switch-over date) |
| `scripts/focus_capture.cjs` | HF-A2: Tab to the first control and the primary action, screenshot, measure the focus indicator and its 3:1 contrast (`after-focus-<w>.png` + JSON) |
| `scripts/bench_state.sh` | Capture integrity: writes `meta.json` (app head/dirty, pending patches, stale doctypes, asset staleness) right before the first `after*` shot |
| `scripts/probe_selftest.cjs` | After changing either script (fixtures for every hard fail and a clean screen with none) |
