# Templates

## 1. Per-screen verdict (`docs/ui-program/verdicts/<area>.md`)

One file per area; one `##` block per screen, newest iteration on top inside the block. Keep it factual.

```markdown
## <Screen title> (`<route>`)  -  <PASS | FAIL | IN PROGRESS>

- Catalog id: `<area>/<screen>` | Surface: form | list | report | workspace | settings | page | block | island | studio
- Job: <role> comes here to <verb> <object>, <frequency>.
- Page type: form | list | report | workspace | settings | page | island-page | studio (baseline `docs/ui-program/baselines/<type>-<width>.json`)
- Evidence: `artifacts/ui-program/<area>/<screen>/` (before.png, after.png, after-1440-dark.png (touch: after-1024-dark.png, after-390-dark.png), after-1024.png, after-390.png, after-scrolled.png, after-focus-<w>[-dark].png + .json, empty-*.png, probe-*.json, meta.json, fingerprint-diff.txt)
- Bench / commit: <bench>@<site>, happiol <sha>

### Score
| Axis | Before | After | Evidence (region / probe) |
|------|--------|-------|---------------------------|
| 1 IA | 1 | 3 | Fields regrouped by task: Identity / Contact / Programme |
| 2 Field relevance | 0 | 3 | fields_above_fold 23 -> 7 |
| 3 Primary action | ... | ... | ... |
| 4 Learnability | | | |
| 5 Help + empty | | | |
| 6 Density/balance | | | |
| 7 Hierarchy + polish | | | |
| 8 KISS | | | |
| 9 A11y | | | |
| 10 Narrow | | | |
| 11 Performance | | | |
| 12 Scroll + overflow | | | probe-*-1440/1024 `scroll.*` |
| 13 Design completeness | | | probe `design.*`, empty/loading shots |
| 14 Layout consistency | | | fingerprint-diff.txt |
| 15 Style consistency | | | probe `tokens.drift`, HF-C2 |
| **Total** | 17 | 41 | Bar: 0 hard fails, >= 39/45, none < 2, axes 1/2/3/12/13/14/15 = 3 |

### Standing checks (PROGRAM.md; every verdict, before and after; any FAIL blocks PASS)
| Check | Before | After | Evidence |
|-------|--------|-------|----------|
| 0 Rendered: probe HF-E0 absent, every screenshot opened and described (no Server Error modal, blank body or not-found) | PASS | PASS | probe jsons, `after_check.sh` output |
| 1 Scroll: no horizontal page scroll at 1440/1024 (HF-S1); no double/nested scroll (HF-S2); nothing clipped, no inner horizontal scroll (HF-S3); sticky bars clean (HF-S4); no jump, CLS <= 0.1 (HF-S5) | FAIL: HF-S2 report datatable + page | PASS | probe-after-1440.json, probe-after-1024.json, after-scrolled.png |
| 2 Lack of design: no raw default look (HF-D3), no unstyled block/field or bare table (HF-D1), all empty/loading states designed (HF-D2) | | | |
| 3 Layout consistency vs `<type>` baseline (HF-L1) | | | fingerprint-diff.txt |
| 4 Style consistency: token drift 0, raw colours 0 (HF-C1); custom = native (HF-C2) | | | probe `tokens`, fingerprint-diff.txt |
| False positives (if any) | | | screenshot + reason, Opus sign-off |

### Critique (before)
- First glance: ...
- Wrong: ... (each item: what, where, why it hurts the job)
- Missing: ...

### Field triage
| Field / column / card | Decision | Where now | Reason |
|-----------------------|----------|-----------|--------|
| mobile_no | must | Tab 1, col 1, row 2 | used every visit to find the member |
| naming_series | drop | hidden | system internal |

### Decision
- Build rung: 1 native | 2 theme | 3a/3b shared component | 4 island | 5 studio - why not lower: ...
- Components used: la.page.kpiHtml, ... | New shared components: none / <name> (approved by Opus <date>)

### Iterations
- it1 <date>: FAIL 33/45, HF-S3 (axis 6 = 1: right column empty below row 3; chart clipped at 1024) -> reflow "Notes" to one column, chart width from card.
- it2 <date>: PASS 41/45, 0 hard fails.

### Open follow-ups
- ...
```

## 2. Before/after evidence (`artifacts/ui-program/<area>/<screen>/`)

```
before.png            1440x900 viewport, seeded, light
before-full.png       full page, seeded, light
empty-before.png      empty state (if the surface has one)
before-1024.png       1024x768 viewport (scroll/overflow standing check)
probe-before-{1440,1024,390}.json   scripts/desk_probe.js output per viewport (hard_fails, scroll, design, tokens, fingerprint)
after.png / after-full.png / after-1440-dark.png (touch: + after-1024-dark.png, after-390-dark.png) / after-1024.png / after-390.png / after-scrolled.png / after-focus-<w>.png+json / empty-after.png / meta.json (bench_state.sh)
probe-after-{1440,1024,390}.json
meta.json             before captured first: `git rev-parse HEAD` + dirty-file list at capture time; lane first-commit sha
after_check.txt       output of scripts/after_check.sh <dir> <repo> <first-commit> (must end `after_check OK`)
fingerprint-diff.txt  output of scripts/fingerprint_diff.cjs <type baseline> probe-after-1440.json (and -1024)
STANDING.md           optional when long: the four standing checks with PASS/FAIL and the evidence file per check
NOTES.md              optional: 3-6 bullet captions pointing at regions ("top-right: one primary 'Add member'")
```
Same seed, same record, same viewport, same role, same zoom for before and after. Crop nothing. When reporting
to the user: show before and after side by side (`screenshot-grid` skill) with the score delta in the caption.

## 3. Reviewer checklist (Opus reviewer; also the worker's self-check)

Gate (any "no" = REJECT, name the item):
- [ ] Real screenshots exist for every required state and viewport, same seed as before.
- [ ] Probe has no HF-E0 (set `__la_probe_opts` with `route` and `expect`) and every screenshot was opened and described; `after_check.sh` ends OK; the full RB-2 set exists (1440/1024/390 light, dark cells per profile, scrolled, focus, role shots).
- [ ] Dark is a real dark page (probe `theme.dark_applied`; touch surfaces by OS emulation), contrast AA in both themes (no HF-A1), touch targets >= 44px (no HF-T1), a visible focus ring (no HF-A2).
- [ ] `meta.json` from `bench_state.sh`: clean app tree, no pending patches or stale doctypes, assets built, head in the branch.
- [ ] Every rubric axis scored with evidence; the pass bar holds.
- [ ] Standing checks recorded before and after; probe `hard_fails` is `[]` at 1440 and 1024 (or each remaining
      item is a signed-off false positive with screenshot); `fingerprint_diff.cjs` exits 0 against the type baseline.
- [ ] Scroll: one scroll container, no horizontal scroll at 1440/1024, nothing clipped, sticky bars clean in
      `after-scrolled.png`, no visible jump on load.
- [ ] Design completeness: nothing left in raw default Frappe look; blocks and HTML fields styled by the library.
- [ ] Field triage table covers every visible field/column/card; no must-have below the fold at 1440.
- [ ] Exactly one primary action, verb + object, visible at the fold.
- [ ] No dead zone > 1/4 viewport; columns balanced; no orphan field or one-field section.
- [ ] Every empty/loading/error state designed (copy rules met).
- [ ] Only tokens and shared components; probe `inline_styles` and `raw_colors` = 0 in changed regions; no new
      `!important`, hex, px, `.btn`/`.form-control`/Frappe-class selector outside the foundation.
- [ ] Dark screenshot has equal quality (contrast, borders visible, charts readable).
- [ ] 390px: no horizontal page scroll, primary action reachable.
- [ ] Copy: sentence case, business words, no enum codes/IDs, help is consequence/example, all `__()`.
- [ ] Shared component changed? Every screen in its `users` list re-shot and still passes.
- [ ] Build rung is the lowest that reaches 3; justification written for rung >= 3.
- [ ] Tests/guards pass: `gen-tokens.mjs --check`, raw colour test, unit tests for new builders/models.
- [ ] Commit hygiene per workspace rules (identity, no attribution).
Verdict words: APPROVE, APPROVE WITH CHANGES (list, small, worker applies without re-review), REJECT (list).

## 4. Sonnet worker brief

```markdown
# Brief: <area>/<screen> - <one-line goal>
Model: the worker model in PROGRAM.md. Escalate to Opus per "Escalation" below; do not improvise design.

## Context
- Screen: <route>, surface <type>, job: <job sentence>.
- Before evidence: artifacts/ui-program/<area>/<screen>/before.png (score <n>/45, hard fails: <codes>). Verdict: docs/ui-program/verdicts/<area>.md#<anchor>
- Bench: <bench> (yours alone), site <site>, base branch origin/integration/master-2 (fetch first), worktree <path>, branch <name>.

## Target (the spec - follow exactly)
1. Layout: <tab/section/column plan as a list, field by field, or block order for a workspace>
2. Fields: hide <list>; move <list>; new help text: <field>: "<copy>"; labels: <old> -> <new>
3. Components: use <la.page.x / LaY>; no new markup. (Or: add shared component <name> per component-architecture.md procedure.)
4. States: empty copy "<text>" + action "<label>" -> <route>; loading = skeleton kind <k>.
5. Build rung: <n>. Files you may touch: <explicit list>. Files you must not touch: hooks.py regions not yours, la_tokens.json (ask), other lanes' files.

## Acceptance
- Rubric target: axes <list> = 3, total >= <n>; probe: fields_above_fold <= <n>, primary_buttons = 1, inline_styles = 0, raw_colors = 0.
- Standing checks: `hard_fails` = [] in probe-after-1440.json and probe-after-1024.json; h_overflow false at 390;
  `node scripts/fingerprint_diff.cjs docs/ui-program/baselines/<type>-1440.json probe-after-1440.json` exits 0 (save output as fingerprint-diff.txt).
- Screens: after.png, after-1440-dark.png (touch: after-1024-dark.png, after-390-dark.png), after-focus-<w>.png, meta.json, after-1024.png, after-390.png, after-scrolled.png, empty-after.png, probe-after-*.json in the evidence folder.
- Guards: `node happiol/frontend/scripts/gen-tokens.mjs --check`; <tests>.
- Report back: commit sha, evidence paths, self-checklist (templates.md §3) with any "no" explained.

## Escalation
Stop and escalate (format §5) on: ambiguity in this spec, an axis you cannot get to target, need for a new
token/component/Frappe-class selector, any blocker > 10 min, reviewer REJECT twice.
```

## 5. Escalation (worker -> Opus)

```markdown
ESCALATION <area>/<screen> <date-time>
Type: ambiguity | axis-blocked | hard-fail-false-positive | baseline-change | new-token | new-component | frappe-selector | blocker>10m | reject-x2
What I tried: <1-3 bullets with evidence paths>
Where it fails: <axis / probe number / screenshot region>
Options I see: A) ... B) ... (cost, risk)
Need from Opus: <a decision | a revised spec | approval>
```
Opus answers with a revised brief section (never "lower the target"), or re-plans the screen. Opus rules:
decide within the same steward tick; record the decision in the verdict's Iterations list; if the answer
creates a shared component or token, it becomes its own brief and blocks the screen.
