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
| Dark | user menu theme toggle or `document.documentElement.dataset.theme="dark"` | `after-dark.png` |
| Narrow | viewport 390x844 | `after-390.png` |
| Error / loading | throttle or a failing call, only when the surface fetches | `after-loading.png` |
| Role | a non-admin role (Loyalty Manager / Staff) when content is role-filtered | `after-<role>.png` |

**Viewports**: 1440x900 is the judging viewport (above-fold budgets assume it); 1280x800 to check
balance; 390x844 for narrow. Full-page screenshot plus a 1440x900 viewport screenshot (the fold matters).

**Path**: `artifacts/ui-program/<area>/<screen>/` where `<area>` is the catalog area slug and `<screen>` the
route slug (`form-loyalty-member`, `list-loyalty-member`, `ws-happiol-home`, `report-loyalty-liability`).

**Probe**: run `scripts/desk_probe.js` in the page (Playwright `page.evaluate(fs.readFileSync(probe))`, or the
browser MCP evaluate tool with the file content) at 1440 and at 390; save as `probe-before.json` /
`probe-after.json` next to the screenshots.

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

**Pass bar**: no axis < 2, total >= 28, axes 1/2/3/7 = 3. Record both before and after totals.

## 4. Iteration rules

- After each build, re-run the whole capture protocol; partial re-shots hide regressions.
- Re-score from the screenshots, not from the spec. If the spec was followed and the score is < bar, the spec
  was wrong: Opus revises the IA plan, not the threshold.
- Max 3 iterations per screen before Opus re-plans from step 4 with a different build rung or IA.
- A fix that improves this screen but changes a shared component must re-shoot every screen that uses it
  (the catalog lists users of each component); otherwise it is not done.
- Never "fix" by hiding a problem off-screen (pushing it below the fold, into a tab nobody opens) unless the
  triage table says it is good-to-have.
