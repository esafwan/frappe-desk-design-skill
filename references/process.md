# Process: see, critique, score, verify

## 1. Capture protocol (before AND after use the identical protocol)

**Bench**: one bench per lane (`fbench up` locally or `rts` on supertester); dev bench `happiol`, site
`happiol-test.localhost`, http://127.0.0.1:8120 with the `Host` header. Never a source bench, never
`saas-cp`/`ury-dev`. Seed data must look like a real store (names, amounts, dates spread over 90 days), not
`Test 1`; a screen judged on empty seed data is not judged.

**States** (capture each that the surface can show):
| State | How | File |
|-------|-----|------|
| Seeded, typical | normal seed | `before.png` / `after.png` |
| Empty | fresh site or filter that returns nothing | `empty-before.png` / `empty-after.png` |
| Dark | desk: `data-theme="dark"` (theme toggle). Counter, guest pages, customer app: OS emulation only (`colorScheme: "dark"`, no `data-theme`) | `after-1440-dark.png`; touch surfaces also `after-1024-dark.png`, `after-390-dark.png` |
| Focus | Tab to the first control and the primary action (`scripts/focus_capture.cjs`) | `after-focus-<w>.png` + `.json` (+ `-dark` on touch) |
| Mid width | viewport 1024x768 | `after-1024.png` (scroll/overflow check) |
| Narrow | viewport 390x844 | `after-390.png` |

**Required cells (standing check 5; a PNG plus a probe JSON each; a missing cell = REVISE on evidence alone):** desk = 1440, 1024, 390 light + 1440 dark. Touch (counter, public/guest, customer app) = 1440, 1024, 390 light + 1024 and 390 dark. Judging width for the focus capture: 1440 desk, 1024 counter, 390 guest/customer app.
| Scrolled | full page after scrolling 400px (sticky bars); must differ from its unscrolled twin | `after-scrolled.png` |
| Error / loading | throttle or a failing call, only when the surface fetches | `after-loading.png` |
| Role | a non-admin role (Loyalty Manager / Staff) when content is role-filtered | `after-<role>.png` |

**Viewports**: 1440x900 is the judging viewport (above-fold budgets assume it); 1024x768 for the scroll and
overflow standing check (and balance); 390x844 for narrow. Full-page screenshot plus a 1440x900 viewport screenshot (the fold matters).

**Path**: `artifacts/ui-program/<area>/<screen>/` where `<area>` is the catalog area slug and `<screen>` the
route slug (`form-loyalty-member`, `list-loyalty-member`, `ws-happiol-home`, `report-loyalty-liability`).

**Probe**: run `scripts/desk_probe.js` in the page (Playwright `page.evaluate(fs.readFileSync(probe))`, or the
browser MCP evaluate tool with the file content) at 1440, 1024 and 390, after the screenshots (it scrolls the
window to read sticky bars); save as `probe-{before,after}-{1440,1024,390}.json` next to the screenshots.
Then `node scripts/fingerprint_diff.cjs docs/ui-program/baselines/<page-type>-1440.json probe-after-1440.json`
(and 1024). Page types: `form`, `list`, `report`, `workspace`, `settings`, `page`, `island-page`, `studio`.
The first screen of a type to PASS (Opus-approved) becomes its baseline: copy its probe JSON there. Changing
a baseline is a design decision (Opus) and re-checks every screen of that type.

**Evidence protocol v2 (binding, RB-2).** (1) Before the first edit capture every `before*` file, and run
`scripts/bench_state.sh <bench-dir> <site> <app> [<app-worktree>] > meta.json` (head, dirty list, pending patches, stale
doctypes, asset staleness). (2) Commit, migrate and build the bench, then run `bench_state.sh` again and capture `after*` from the
committed, clean tree; `meta.json` is taken right before the first `after*` screenshot (on supertester run it through `rts`
and copy the JSON back). (3) Required set per screen: the cells in the table above, 1440 scrolled-400, one
`after-focus-<judging w>` capture, Admin + Loyalty Manager where content is role-filtered, `fingerprint-diff.txt` (desk); any
missing = REVISE on evidence alone. (4) Before probing set `window.__la_probe_opts = { route, expect, state }`: `route` is the
requested route (slug `loyalty-member/view/report`, canonical `List/Loyalty Member/Report`, or a path such as `/counter/bill`),
`expect` a selector (or array) for the element that proves the screen rendered, `state` is `ok` (default), `empty` or `error`
(the state the capture is meant to show; `public-referral-unknown` uses `state:"error", expect:".la-guest__card"`). The old
`window.__la_probe_route` still works. If the probe returns **HF-E0**, nothing else was measured: the page did not render.
Islands and the counter mount late: wait for the skeleton to leave and re-probe before treating it as a crash. Open every
screenshot and say what you see. (5) Run `scripts/after_check.sh <evidence-dir> <app-repo> <first-lane-commit-sha>
[--profile desk|touch] [--no-before] --strict` (point it at the APP worktree). It exits 1 on: identical before/after bytes, a before file
newer than the lane's first commit, a `-scrolled` twin, a dirty tree, a missing `fingerprint-diff.txt`; **and** missing matrix
cells, any two byte-identical PNGs, a dark shot whose probe is missing or says `theme.dark_applied:false` (touch: also
`prefers_dark:false`), a probe with HF-E0 / `route.match:false` / `expect_missing`, no focus capture at the judging width, and
`meta.json` missing, dirty, with pending patches, stale doctypes, stale assets, or an `app_head` not in the branch. `--no-before`
(touch profile or `new_surface:true` only) skips the before/after pairing rules and nothing else. Run it with `--strict` (opt-in until the
switch-over date in STEWARD.md; without the flag the new rules only warn, and a set that only warns is not accepted as evidence). A lane cannot claim done while it refuses.

## 2. Critique structure (write it before scoring)

1. **Job**: one sentence, "<role> comes here to <verb> <object> about <frequency>".
2. **First glance**: where the eye lands in the first second; is that the most important thing?
3. **Inventory**: every visible element with a verdict keep / move / merge / drop and a reason.
4. **Missing**: states, help, actions, context (e.g. member's balance on the redeem form).
5. **Layout facts**: column balance, dead zones (name the region), fold content, alignment breaks.
6. **Consistency**: components that differ from the Happiol library; raw styles found by the probe.
7. **Narrow + dark**: what breaks.
Critique is about the user's job, not about taste. "Looks dated" is not a finding; "the status is only colour,
the delta has no period, the CTA sits below the fold at 1440x900" are findings.

## 3. Scoring anchors and measurements

Score with evidence. A 3 means "a Linear/Stripe designer would not change it".

| Axis | 3 | 2 | 1 | 0 | Measure / evidence |
|------|---|---|---|---|--------------------|
| 1 IA | Task-ordered groups, one home per concept, nav label = page title | Minor misplacement | Model-ordered, hunting needed | Incoherent | Inventory; path from entry to job done (clicks) |
| 2 Field relevance | Fold = must-haves only, triage table complete | 1-2 good-to-haves above fold | Many irrelevant visible | All fields dumped | Probe `fields_above_fold`, triage table |
| 3 Primary action | Exactly one, verb+object, visible at fold | One but weak label | Competing primaries | None / hidden | Probe `primary_buttons`; screenshot |
| 4 Learnability | No jargon, guided next step, sensible defaults | One unclear label | Codes/IDs visible, hidden prerequisite | Cannot complete without help | Probe `enum_like_text`; copy review |
| 5 Help + empty | Every non-obvious input has help; every empty region designed | A few gaps | "No data" or blank boxes | Broken empty state | Empty screenshot; probe `empty_widgets` |
| 6 Density/balance | Columns within ~15% height of each other, no dead zone > 1/4 viewport | One soft gap | Half-empty column, orphan sections | Mostly empty or wall of fields | Probe `column_imbalance`, `sparse_sections` |
| 7 Consistency | Only shared components + tokens, light/dark identical quality | One off-system detail | Several one-offs | Different system | Probe `inline_styles`, `raw_colors`; side-by-side with library |
| 8 KISS | Every element has a job | One redundant element | Duplicates or decoration | Clutter dominates | Inventory drop count |
| 9 A11y | AA both themes, names, focus, no colour-only | Minor misses | Unlabeled controls / low contrast | Unusable by keyboard | Probe `unlabeled_controls`, `small_targets`; axe if available |
| 10 Narrow | Clean single column at 390, CTA reachable | Minor wrap issues | Horizontal scroll, clipped | Unusable | Probe at 390 `h_overflow` |
| 11 Performance | Useful paint < 1.5s, no layout shift, skeletons | < 3s | Visible waterfall / jump | > 5s or blocking | Navigation timing in probe, network panel count |
| 12 Scroll + overflow | One scroll container, nothing clipped, sticky bars clean at 1440/1024 | Only ellipsis without tooltip | Any HF-S | Page unusable without scrolling sideways | Probe `scroll.*`, `hard_fails` HF-S*, `after-1024.png`, `after-scrolled.png` |
| 13 Design completeness | Every region intentionally designed, all states designed | One minor stock element left (e.g. default sidebar stat) | Any HF-D | Raw default Frappe screen | Probe `design.*`, empty/loading screenshots |
| 14 Layout consistency | Fingerprint diff clean vs baseline | Cosmetic difference within tolerance noted | HF-L1 | No common layout with siblings | `fingerprint_diff.cjs` output |
| 15 Style consistency | Drift 0, raw colours 0, custom = native | One documented false positive | Any HF-C | Different visual system | Probe `tokens.*`, `raw_colors`, HF-C2 from the diff |

**Pass bar**: zero hard fails, no axis < 2, total >= 39/45, axes 1/2/3/12/13/14/15 = 3. Record both before
and after totals. Axis 7 is hierarchy and polish only; token use is axis 15.

## 4. Standing checks: hard-fail codes

Any code below blocks PASS regardless of score. Probe codes come from `desk_probe.js` (`hard_fails`), layout and
native-vs-custom codes from `fingerprint_diff.cjs`; HF-D3 is a reviewer judgment on the screenshot.

| Code | Condition | Measured by |
|------|-----------|-------------|
| HF-E0 | **page not rendered or wrong page**: visible `.modal.show` with Server Error / Not permitted / msgprint / "Not found"; no visible screen root (chain: `opts.root`, `.layout-main-section`, `#app`, `.la-guest__card`, `.page-content-wrapper`, body; `root_used` recorded); blank body; `expect missing` (an `opts.expect` selector has no visible match); `designed error state` (`.la-pg__state--error`, `.la-obj__state--error/denied`, a matching `[role=alert]`) unless `state:"error"`; `still loading` (skeleton or `aria-busy` over 25% of the root); `blank canvas` (empty svg/canvas covering 40%+ of the root) unless `state:"empty"`; `route mismatch` (desk and non-desk). The probe returns this and nothing else; blocks every other score and every PASS | probe `hard_fails[0]`, `e0`, `route`, `expect` |
| HF-A1 | text contrast below WCAG AA (4.5:1, large text 3:1), computed from composited colours in both themes; disabled controls and gradient/image backgrounds (`unknown`) are exempt | probe `contrast.fails` |
| HF-A2 | no visible focus indicator (outline or ring under 2px / unchanged, or under 3:1 against its background) on the first control or the primary action | `focus_capture.cjs` JSON |
| HF-T1 | touch surface: a standalone target under 44x44 CSS px (a checkbox/radio counts with its label box; inline links in a sentence and hidden inputs are not targets) | probe `touch_targets` |
| HF-S1 | `documentElement.scrollWidth > clientWidth` at 1440 or 1024 | probe `h_overflow` |
| HF-S2 | page scrolls vertically AND a non-overlay inner region also scrolls vertically; or scrollers nested | probe `scroll.inner_vertical`, `scroll.nested` |
| HF-S3 | horizontal scroll inside content at >= 1024, or overflow hidden/clip cutting a table, chart, card or block | probe `scroll.inner_horizontal`, `scroll.clipped`; also **cell level**: `scrollWidth > clientWidth` on `td`, `th`, `.dt-cell__content`, `.list-row-col` (ellipsis with a `title` tooltip is a designed truncation and exempt) via `scroll.clipped_cells` |
| HF-L2 | list/datatable header column x differs from first-row cell x by more than 4px, or head and row column counts differ | probe `scroll.misaligned_columns` |
| HF-S4 | two pinned (sticky/fixed) bars overlap after scrolling | probe `scroll.pinned_overlaps` |
| HF-S5 | CLS (largest session window, since route start) > 0.1; desk-frame shift reported apart as `perf.cls_shell` | probe `perf.cls`, `perf.cls_shell` |
| HF-D1 | HTML field or Custom HTML Block content without Happiol classes/styles; bare `<table>` | probe `design.unstyled_blocks`, `design.bare_tables` |
| HF-D2 | empty widget; a region that fetches data with no designed empty or loading state | probe `empty_widgets`; empty/loading screenshots |
| HF-D3 | screen still in raw default Frappe look: no hierarchy, stock chrome (`design.default_chrome_visible`) left without a reason | reviewer |
| HF-L1 | fingerprint deviates from the page-type baseline: gutter +-4px, content width/right gap +-8px, head height +-4px, title size, button/control height +-1px, grid gap, body font, row height +-2px, right-rail width +-8px, primary-action placement (in head, right gap +-8px), card and form-section-card radius/padding/border/shadow. A page_type mismatch between baseline and screen is a usage error (exit 2). v16 selectors: title = last `.es-breadcrumbs__label` in `.page-head .page-title`; primary = `.page-head .primary-action` | `fingerprint_diff.cjs` |
| HF-C1 | token drift: a Happiol-owned element's computed colour, background, border colour, radius, font size or shadow matches no defined token; raw colour in an inline style | probe `tokens.drift`, `raw_colors` |
| HF-C2 | a custom card/KPI (`.la-card`, `.la-kpi`) differs from the native card on the same screen in radius, border or shadow | `fingerprint_diff.cjs` |

Allowed inner scrollers (not HF-S2): modals, dropdowns, autocomplete lists, code/text editors, sidebars. The probe
cannot see intent: a flagged item judged a false positive is listed in the verdict with a screenshot and a
reason, signed off by Opus. Never widen the allowlist to make a screen pass; fix the screen.

## 5. Iteration rules

- After each build, re-run the whole capture protocol; partial re-shots hide regressions.
- Re-score from the screenshots, not from the spec. If the spec was followed and the score is < bar, the spec
  was wrong: Opus revises the IA plan, not the threshold.
- Max 3 iterations per screen before Opus re-plans from step 4 with a different build rung or IA.
- A fix that improves this screen but changes a shared component must re-shoot every screen that uses it
  (the catalog lists users of each component); otherwise it is not done.
- Never "fix" by hiding a problem off-screen (pushing it below the fold, into a tab nobody opens) unless the
  triage table says it is good-to-have.
