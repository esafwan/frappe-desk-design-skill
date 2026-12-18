# Global desk CSS and theme ("Quiet Ledger")

For: any change to how the whole Happiol desk looks (colours, type, radius, density, buttons, sidebar look, cards).
Written to be followed step by step. If a step says STOP, stop and ask the coordinator.

Sources (read these, not memory):
- Spec: workspace `docs/ui-program/specs/desk-theme-character.md` (rev 2, "Quiet Ledger"; the anti-slop table lives there).
- Rev 1 mock (Ember/Fraunces, OUTDATED, do not copy colours or fonts from it): workspace `docs/ui-program/mocks/la-character.css`.
- Live sheet (work in progress, branch `ui/theme-quiet-ledger`, worktree `worktrees/happiol-theme`, still UNTRACKED at 2026-12-18):
  `happiol/public/css/la-character.css`, `happiol/public/css/la-theme-tokens.css`, `happiol/public/fonts/{Geist-Variable.woff2,GeistMono-Variable.woff2,OFL.txt}`.
- Frappe v16 source: `~/frappe/masters/v16/apps/frappe/frappe/public/css/espresso/` and `public/scss/{common,desk}/css_variables.scss`.

---

## 1. How Frappe v16 tokens work

Files in `frappe/public/css/espresso/` (verified 2026-12-18):

| File | What it holds | Notes |
|---|---|---|
| `colors.css` | Scales: `--ink-*` (text), `--surface-*` (backgrounds), `--outline-*` (borders), e.g. `--surface-base`, `--surface-gray-1..`, `--outline-gray-1` | Light block on `:root, [data-theme="light"]`; dark pair block on `[data-theme="dark"]` (line ~591) |
| `legacy.css` | Old names aliased onto the scales: `--bg-color`, `--fg-color`, `--card-bg` (all `var(--surface-base)`), `--text-color` (`var(--ink-gray-8)`), `--border-color` (`var(--outline-gray-1)`) | Has its own `[data-theme="dark"]` block |
| `radius.css` | Radius scale on `:root` | |
| `spacing.css` | Spacing scale | |
| `typography.css` | Font stack and text sizes in its `:root` block | |
| `effects.css` | Shadows | |

SCSS variables (compiled into the desk bundle):
- `scss/common/css_variables.scss`: `--padding-xs 5px`, `--padding-sm 7px`, `--padding-md 15px`, `--padding-lg 20px`, `--padding-xl 30px`, `--btn-height 28px`, `--input-height`.
- `scss/desk/css_variables.scss`: `--list-row-height 30px`.

Dark mode: Frappe stamps `data-theme="dark"` on `<html>`. Write dark rules as `[data-theme="dark"]` (what espresso uses) or `:root[data-theme="dark"]`. Both match the root element.

### Rule: override the token scales first, selectors second
1. Can a token change it? (e.g. `--border-color`, `--btn-height`, `--list-row-height`) -> set the token. Done.
2. Only if no token reaches it -> write a selector rule, and that rule must use tokens (`var(--la-*)`), never a hex.
3. Never set the same colour twice (token + selector). If you do, the dark pair breaks.

---

## 2. Live-DOM component names in v16 (they differ from v15 docs)

| Thing | Selector on the live v16 DOM |
|---|---|
| Buttons | `.es-button[data-variant="solid"|"subtle"|"outline"|"ghost"]`, theme `[data-theme="red"]`, size `[data-size]`, icon-only `[data-icon-button="true"]`. Old `.btn`, `.btn-primary` still exist on older screens: style both. `.es-button` colours come from its own vars: `--bt-solid-bg`, `--bt-solid-fg`, `--bt-fill-bg`, `--bt-fg`, `--bt-border`, `--bt-focus` (set those, do not fight `background`) |
| Badges | `.es-badge[data-theme="green"|"orange"|"red"|"blue"|"gray"...]`, plus old `.indicator-pill.<colour>` |
| Rail (dock) | `.dock`, `.dock-item`, `.dock-utilities`, `.dock-user` (see `desk-sidebar-rail.md`) |
| Breadcrumbs | `.es-breadcrumbs__item`, current page `[aria-current="page"]`, text `.es-breadcrumbs__label` |
| Workspace widgets | `.widget` with `.number-widget-box`, `.shortcut-widget-box`, `.links-widget-box`, `.dashboard-widget-box`, `.quick-list-widget-box` |
| Form page | `.std-form-layout > .form-layout > .form-page`; sections `.form-section.card-section`; tabs `.form-tabs-list .nav-link(.active)` |
| List rows | `.list-row-container` > `.list-row`; head `.list-row-head`; selected `.list-row-container:has(.list-row-checkbox:checked)` |
| Sidebar rows | `.standard-sidebar-item` with `.active-sidebar` or `.selected`; `.item-anchor`, `.sidebar-item-label`, `.sidebar-item-icon` |

### Verify a selector before writing CSS (mandatory)
Never write CSS for a selector you have not seen match on the live page. Run this in the page (Playwright `page.evaluate` or the browser MCP evaluate) on `http://127.0.0.1:8120` with Host `happiol-test.localhost`:

```js
(sel => [...document.querySelectorAll(sel)].slice(0, 5).map(e => {
  const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  return { cls: e.className, x: r.x, w: r.width, h: r.height, bg: cs.backgroundColor, color: cs.color, radius: cs.borderRadius };
}))(".es-button[data-variant='solid']")
```
- Empty array -> the selector is wrong for this screen. STOP, find the real one with `document.querySelector(...).outerHTML.slice(0,400)`.
- Run it in light and dark (set `document.documentElement.dataset.theme = "dark"`).
- If the element is inside a shadow root (`.frappe-island`), the probe will not see it; see section 5.

---

## 3. Happiol token pipeline (never hand-edit generated files)

```
public/tokens/la_tokens.json          <- the ONLY file you edit for token values (palette lives in its `theme` section)
        |  node frontend/scripts/gen-tokens.mjs     (npm: `gen-tokens`; `check-tokens` = --check, run by `build`)
        v
public/css/la-tokens.css              GENERATED entry: imports espresso fallback + la_foundation.css (+ la-theme-tokens.css), declares alias tokens
public/css/la_foundation.css          GENERATED: literal scales, light/dark pairs, density; also the "Frappe literal patches" block (the PATCHES string in gen-tokens.mjs)
public/css/la-theme-tokens.css        GENERATED (theme branch): Quiet Ledger palette, light on :root, dark on [data-theme=dark]
public/css/la_espresso_fallback.css   GENERATED copy of installed espresso (`gen-tokens.mjs --sync-espresso <frappe/public/css/espresso dir>`)
```

Steps to change a token or a Frappe literal patch:
1. Edit `happiol/public/tokens/la_tokens.json` (values) or the `PATCHES` string in `happiol/frontend/scripts/gen-tokens.mjs` (frame rules like the sidebar reserve).
2. `cd happiol/frontend && node scripts/gen-tokens.mjs`.
3. `node scripts/gen-tokens.mjs --check` must pass (lint: no hex/rgb in la-tokens.css, la_foundation.css, la_primitives.css block).
4. Commit the source AND the regenerated files together.

DON'T: edit `la-tokens.css`, `la_foundation.css`, `la-theme-tokens.css` by hand (the next generate wipes it, and `--check` fails the build).

Load order (`happiol/hooks.py` `app_include_css`, verified on `ui/theme-quiet-ledger`): `la-tokens.css` -> `la-character.css` -> `surfaces/*.css` ... -> `la_layout.css`, ... -> `la_ui.bundle.css`. `web_include_css` also loads `la-tokens.css` + `la-character.css` (login/guest pages).
- `la-character.css` holds rules only, no colour literal; it is NOT gated by `body[data-la-scope]`.
- Surface sheets (`surfaces/*.css`) consume `--la-*` tokens only; never a hex.

---

## 4. Specificity gotchas (found in practice)

| Gotcha | Symptom | Fix used |
|---|---|---|
| `body[data-la-scope]` gates in surface sheets | Your global rule loses on Happiol pages only | Match or beat it without `!important`; prefer changing the token the surface reads |
| `surfaces/la_block_a4.css` uses `body[data-la-scope] [id=...] .form-section.card-section:not(:has(..))` | Form section card style ignored | Repeat the class: `.std-form-layout .form-section.card-section.card-section.card-section.card-section { ... }` (comment why) |
| Workspace widget border/shadow | Stock border wins | Scope with `[data-page-route] .widget { ... }` and `[data-page-route] .widget .widget { box-shadow:none }` |
| `.es-button` colour | Setting `background` flickers on hover/active | Set the `--bt-*` vars on `.es-button` |
| `!important` | Banned except to beat Frappe inline styles on charts | Use specificity or tokens |

---

## 5. Things CSS cannot reach, and the source-level fix

| Thing | Why CSS fails | Fix at source |
|---|---|---|
| Number value / charts inside a `.frappe-island` shadow root, colour hard-coded | Outer selectors do not cross the shadow boundary; only inherited props (font, color) reach in | Pass tokens at source: Dashboard Chart colours and island props name `var(--la-chart-N)` (`chart_options.py`, `public/js/la_chart_style.js`, island chart components). For the number value, set inherited `font-family`/`font-variant-numeric` on `.number-widget-box .frappe-island` |
| App logo `<img>` (`.header-logo img`, `.dock-logo img`) | CSS cannot recolour an img; `filter` is banned | Edit the SVG file itself: `happiol/public/images/la-mark.svg` (neutral charcoal tile) |
| SVG glyph shapes (icon paths) | CSS controls stroke width/colour, not the shape | Change the icon name at source (sidebar JSON `icon`, workspace shortcut icon), stroke via `.icon { stroke-width:1.75px }` |

---

## 6. Quiet Ledger design decisions (owner-approved, rev 2)

DO:
- Font: Geist for everything, self-hosted, system sans fallback:
  `--font-stack: "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`
  Mono (`Geist Mono`) only for code and IDs. Hierarchy by size and weight 400/500/600 and `tabular-nums`.
- Pine accent (light `#0E6E66`, hover `#0B5A53`; dark `#4FC3B6`, hover `#71D1C5`) ONLY on: primary button fill, content links, focus ring, checkbox/radio (`accent-color`).
- Near-white neutral surfaces: canvas `#F7F8F8`, cards `#FFFFFF`; dark canvas `#141516`, card `#1B1D1F`. (Values live in `la_tokens.json` `theme`; never paste hex into a sheet.)
- Sidebar active row: neutral grey fill `--la-active-bg`, `--heading-color` text, weight 500.
- Active form tab: 2px `--heading-color` underline (neutral).
- Chart palette (tokens `--la-chart-1..6`: Pine, slate, sage, saffron, plum, rose). Series order: Pine, sage, saffron, plum, slate (= tokens 1, 3, 4, 5, 2). Hex values: light #0E6E66, #2F4367, #6D9051, #CB800D, #A1539E, #8E2433; the spec (rev 3) now matches the sheet. Token source is `la_tokens.json` (`theme` section) -> generated `la-theme-tokens.css`; never hand-edit the generated file.
- Radius: controls 8px, cards 14px, modals 18px, full only on pills and avatars. Controls 32px, list rows 40px.

DON'T:
- No coloured top rule or left accent bar on cards, rows, sidebar items, callouts.
- No gradients, no glass/`backdrop-filter`, no glow or coloured shadows, no serif, no emoji icons, no Inter/Space Grotesk.
- No accent on sidebar, tabs, number cards, icons, required mark.
- No uppercase micro-labels (sentence case, 12px, muted, 500).
- No centered workspace headings.

### Anti-slop checks (run on the sheet; any hit fails)
`tools/ui-program/theme_checks.sh` exists on `ui/program` (since ceed9c614; verified 2026-12-18). Run it first: `tools/ui-program/theme_checks.sh` (static), `--evidence DIR` (gate a `theme_capture.cjs` output), `--live` (computed styles on the five reference screens, needs a slot lease). It prints PASS/FAIL per check and exits 1 on any fail. The manual equivalents are:

```sh
S=happiol/public/css/la-character.css
rg -n 'gradient\(' $S                                  # must be empty
rg -n 'backdrop-filter|background-clip:\s*text' $S     # must be empty
rg -n 'inset [1-9]px 0 0' $S                           # must be empty (left bars)
rg -n 'border-left(-width)?:\s*[2-9]' $S               # must be empty
rg -n '#[0-9a-fA-F]{3,8}\b|rgb\(' $S                    # must be empty (colour lives in la_tokens.json)
rg -in 'inter|grotesk|fraunces|serif"' $S              # only the sans-serif fallback may match
rg -n '!important' $S                                  # only chart inline-style overrides
rg -nP '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' $S     # must be empty (emoji)
rg -n 'text-transform:\s*uppercase' $S                 # list/report header cells only
```
Then the computed-style checks from the spec table (top border 0 on `.widget`, active row grey with R/G/B within 6, etc.) on the five reference screens.

### Muted text
`--text-light` (#6A7078 light, #8B9199 dark) and `--ink-gray-4/5` (#656C74 / #60676F light) were darkened for AA; the older spec values (#7A8088, #868C94) are wrong now. Logo is the neutral `public/images/la-mark.svg`.

### Fonts
- Self-host woff2 in `happiol/public/fonts/` with `OFL.txt` (SIL OFL, from vercel/geist-font). `@font-face { font-display: swap; }`.
- No Google Fonts request at runtime. Adding new font binaries: STOP and ask the owner first.

### Contrast
- Every text/background pair >= 4.5:1, focus ring and non-text >= 3:1, in light AND dark. The repo test `happiol/tests/contrast_tokens.py` checks token pairs; rerun after any palette change. Status pill pairs (`color-mix(in srgb, <status> 10%, var(--fg-color))` with status text) must be checked too.

---

## 7. Before/after screenshot protocol
1. Before any edit: capture before shots (bench at base commit).
2. Widths 1440, 1024, 390; light and dark = 6 shots per screen.
3. Screens: workspace (`/desk/happiol`), list (`/desk/loyalty-member`), form (`/desk/loyalty-member/new`), a report, a modal.
4. Use `scripts/desk_probe.js` + `scripts/focus_capture.cjs` (Tab: focus ring visible everywhere), then `scripts/after_check.sh` (refuses identical before/after, missing dark).
5. Store under `artifacts/screens/dev/<lane>/` with `before-*` / `after-*` names.

## Checklist (theme change)
- [ ] Changed a token first; selector only where no token reaches.
- [ ] Every new selector probed on the live DOM (light + dark), non-empty.
- [ ] No hand edit to generated CSS; `gen-tokens.mjs --check` passes.
- [ ] Anti-slop rg block all empty.
- [ ] Accent appears only on primary button, links, focus ring, checkbox/radio.
- [ ] Contrast test passes; focus ring visible on Tab.
- [ ] 1440/1024/390 x light/dark before and after captured; `after_check.sh` green.
