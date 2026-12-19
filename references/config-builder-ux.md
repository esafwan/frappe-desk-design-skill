# Config / builder / wizard UX checklist

For: rule, journey, campaign and engagement builders, settings pages, multi-step setup, gallery-to-builder
flows. Goal: a business user makes an informed decision on every control without opening docs.
Each item: tick it only with evidence (screenshot region or probe number). PASS = what you must see;
FAIL = what to log as a finding. Layout numbers live in `surface-rules.md`; strings in `copy-rules.md`; form
mechanics in `desk-form-design.md`. If they disagree, those win; report it.

## 1. Purpose and framing

- [ ] Page title names what is being made and for whom.
  PASS: "New birthday offer for members". FAIL: "Rule", "Configuration", the DocType name.
- [ ] Subtitle states the outcome in business words.
  PASS: "Members get a reward on their birthday week; you pay only when they redeem." FAIL: restates the title, or describes fields.
- [ ] Every section has a title plus a one-line subtitle saying why it exists.
  PASS: "Limits - keeps cost predictable". FAIL: bare heading, or a subtitle that repeats it.
- [ ] The user can say what the screen produces after 5 seconds, without scrolling.
  PASS: outcome visible at the fold. FAIL: first screen is a field list.
- [ ] Gallery-to-builder: each template card says outcome, who it suits and effort; opening it lands on a prefilled, valid draft.
  PASS: "Use template" gives a runnable draft. FAIL: blank builder, or a card named only "Template 3".

## 2. Per-setting "why" help

Applies to every setting that limits, schedules or guards: frequency, cap/limit, budget, start/end dates,
eligibility ("ground"), approver, kill switch, acknowledgement, dry run.

- [ ] Help states what it does, why you would set it, a sensible default, and what happens if left empty.
  PASS: "Max 1 per member per 30 days. Stops repeat claims. Default 30. Empty = no limit." FAIL: "Enter the frequency."
- [ ] Help is not a restatement of the label (`copy-rules.md`: consequence or example, <= 120 chars; split into
  help + empty-behaviour line when it needs more).
  PASS: adds a consequence. FAIL: label in a sentence.
- [ ] Empty/unset behaviour is explicit for every optional guard.
  PASS: placeholder or hint "No end date: runs until stopped". FAIL: user must guess whether blank means off, unlimited or error.
- [ ] A default is pre-filled wherever a safe one exists, and marked as default.
  PASS: "Default: 30 days". FAIL: empty required box on a fresh draft.
- [ ] Consequence preview updates live as inputs change.
  PASS: "About 420 members qualify. Cost up to Rs 21,000." FAIL: numbers only after save, or never.
- [ ] Preview states its basis and freshness (period, sample, "estimate").
  PASS: "Based on last 90 days, updated now". FAIL: unexplained number.
- [ ] Money-, volume- and audience-affecting settings sit next to their preview.
  PASS: same section. FAIL: effect shown on a different tab.
- [ ] Risky settings say who is affected and from when ("Applies to bills from today").
  PASS: scope + timing. FAIL: nothing, or a generic warning icon.
- [ ] Guards are named for the owner's worry, not the mechanism.
  PASS: "Pause everything if cost passes the budget". FAIL: "Enable circuit breaker".

## 3. Information architecture

- [ ] Order follows the user's task ("who -> when -> what they get -> limits -> review"), not the data model.
  PASS: sections read as a sentence. FAIL: DocType field order, child tables first.
- [ ] Controls are sorted by frequency tier and placed accordingly:
  set-once (collapsed or first-run section) / change-often (primary surface) / rare (Advanced section).
  PASS: tier recorded per control in the worksheet (7.3) and the layout matches. FAIL: rare control above the fold, or a daily control in Advanced.
- [ ] Progressive disclosure never buries what must be seen.
  PASS: required, risky and money-affecting controls are always visible, never inside a collapsed group or hover. FAIL: budget or approver hidden under "More".
- [ ] A collapsed section shows its current value in the header ("Limits: 1 per 30 days, no budget cap").
  PASS: header carries state. FAIL: user must open it to learn what is set.
- [ ] Container choice follows rules of thumb:
  - > 8 must-have inputs on one surface -> split (sections, stepper or tabs).
  - 2 columns only for short related pairs (start/end, min/max); long text, tables, pickers span full width.
  - Tabs for distinct jobs (Design / Audience / Results), never for length or to hide a long form; max 5.
  - Stepper only for a strictly ordered first run (<= 6 steps) where later steps depend on earlier ones; editing an existing item is not a stepper.
  - Side panel for a detail of one item on a canvas/list (node, step, row) that needs context kept visible.
  PASS: container matches the job. FAIL: tabs holding 3 fields; stepper on a daily-edit screen; 3 columns of inputs.
- [ ] A live summary sentence or preview is visible while editing.
  PASS: sticky right rail on wide, collapsible bar on top at 390; reads "Sends a WhatsApp offer to ~420 members every Monday". FAIL: only on the final step, or below the fold.
- [ ] The primary action is sticky and always reachable (top-right, or bottom bar at 390); label is verb + object.
  PASS: "Start campaign" visible at any scroll. FAIL: "Save" at page end; several equal primaries.
- [ ] Status and next step are always visible in the head: Draft / Ready / Live / Paused, plus "Next: add an audience".
  PASS: both shown. FAIL: status only in a list, or no hint what is missing to go live.
- [ ] Missing prerequisites appear as a checklist that links to the field ("2 things to fix before you can start").
  PASS: click scrolls and focuses. FAIL: error only on submit.

## 4. Lifecycle features

Every feature below, where it applies: discoverable (button or menu, not hidden), labelled verb + object,
states its effect and whether it is reversible.

- [ ] Duplicate / clone: "Duplicate rule" -> opens a draft copy named "Copy of ..."; says what is not copied (stats, history).
- [ ] Revise a live item: "Edit live campaign" states whether running instances change, and offers a draft-revision path when edits are risky.
- [ ] Save draft / resume: autosave or explicit "Save draft"; list shows Draft with last-edited time; reopening restores the step and scroll.
- [ ] History / versions: "Version history" with who, when, what changed (field-level diff), and "Restore this version".
- [ ] Who changed what: owner, last editor and time in the head or a visible Activity panel.
- [ ] Dry run / test: "Run test" on sample or a chosen member; shows what would happen, sends nothing, says so.
- [ ] Approval: shows who must approve, current state and what the approver sees; edit-after-approval behaviour stated.
- [ ] Stop / resume: "Pause campaign" says what happens to in-flight items and to members already queued; "Resume" says whether missed runs catch up.
- [ ] Retire / archive: "Retire rule" says effect on past data and whether it can be restored.
- [ ] Destructive or irreversible actions confirm with consequence ("Deletes 3 drafts. Live campaigns are not affected."), name the object, and use the verb on the confirm button.
  PASS: all of the above. FAIL: "Are you sure?", icon-only trash, a feature that exists only in the Frappe menu with a doctype-speak label.

## 5. States and breakage

- [ ] Empty (zero items): what this is + why empty + one action (`copy-rules.md`). FAIL: blank list, "No data".
- [ ] Loading: skeleton of the final shape; previews show a placeholder, not a stale number.
- [ ] Error: what happened + how to fix, retry kept, rest of page usable. FAIL: toast "Something went wrong".
- [ ] Validation names the fix next to the field ("End date must be after 1 Mar") and the summary counts remaining issues.
- [ ] Disabled controls always give a reason on hover/focus and inline ("Needs an audience first"). FAIL: silently greyed.
- [ ] Permission-limited users get a read-only view with one line saying why and who can edit. FAIL: buttons that error on click.
- [ ] Long names (80+ chars) truncate with title tooltip; 50+ items scroll or search inside the control; zero items has its own empty state.
- [ ] 390px: one column, no horizontal page scroll, sticky primary action reachable, summary collapsible, 24px+ targets.
- [ ] Dark mode: previews, chips, diagrams and warnings keep AA contrast via tokens.
- [ ] Double-click on primary action creates one item (button disables during request, shows progress).
- [ ] Refresh or back mid-flow: draft kept or a clear warning; deep link reopens at the same step.
- [ ] Unsaved changes: leaving prompts with "Discard changes / Keep editing"; no prompt when nothing changed.
- [ ] Stale data: if another user changed the item, the user is told on save and sees the diff, not a silent overwrite; live item shows "Updated 2 min ago" or a refresh hint.

## 6. Aesthetics and complexity audit

- [ ] Hierarchy: one clear title, section titles one step down, controls quieter than titles; the eye lands on the next decision.
- [ ] Alignment and spacing: one left edge for labels and inputs, section gaps > field gaps, one rhythm (token spacing steps).
- [ ] Consistent controls: same control for the same data type everywhere (one date picker, one amount input, one segmented control pattern).
- [ ] No dead columns: both columns end within ~1-2 rows; a lone field in a column means reflow.
- [ ] Tokens only: no raw hex, px or numeric weights in owned DOM (`desk_probe.js` HF-C1/C2 empty).
- [ ] Complexity audit, per control and per region: "what job does this do?"
  PASS: each has a named job in the worksheet, or is removed/merged/defaulted. FAIL: control kept "because the DocType has it", two ways to do one thing, decorative panels.
- [ ] Guardrail: simplification never removes information the user needs to decide (cost, audience size, limits in force, who approves, what is irreversible). If cutting hides a decision input, move it into the summary or help instead.
  PASS: before/after list of removed items, each with the reason. FAIL: a cleaner screen that now needs the docs.

## 7. Scoring

### 7.1 Mapping to the 15-axis rubric (`SKILL.md`)

| Axis | Config-screen lens |
|---|---|
| 1 IA | Section 3: task order, frequency tiers, container choice |
| 2 Field relevance | Frequency tier per control; nothing set-once above the fold |
| 4 Intuition | A first-time user finishes with no docs; business words; sections 1-2 |
| 5 Help + empty states | Section 2 per-setting why; section 5 states |
| 6 Density + balance | Section 6 alignment, dead columns, rhythm |
| 8 KISS | Complexity audit with the guardrail |

Other axes (3, 7, 9-15) are scored as usual; sections 4-5 also feed 3, 10, 12, 13.

### 7.2 Decision-readiness (0-3), an extra score recorded next to the 15 axes

- 3 = every limiting/scheduling/guarding setting has what/why/default/empty-behaviour, a live consequence
  preview exists for audience and money, and a first-time user can answer the worksheet questions from the UI.
- 2 = most settings explained; preview exists but static or partial; one or two questions need docs.
- 1 = labels only; effects visible only after saving or going live.
- 0 = user must ask someone or read docs to set safely.
Pass bar for config/builder screens: decision-readiness 3, and axes 1, 2, 4, 5, 8 at >= 2 (plus the standing
bar in `SKILL.md`: axes 1, 2, 3, 12-15 at 3). Any money-affecting or irreversible setting without a preview or
confirm is a blocker whatever the score.

### 7.3 Per-screen worksheet (copy into the verdict)

```
Screen:            <name, route, page type>
User job:          <one sentence: "Owner sets up a birthday offer in 5 minutes, once">
User / frequency:  <role, how often, expertise>
Controls:
| Control | Tier (set-once / often / rare) | Where (section) | Why-help? (what/why/default/empty) | Preview? | Verdict (keep/move/default/drop) |
First-time-user questions and where the UI answers them:
| Question | Answered by (section/help/preview) | Gap? |
  e.g. "Who gets this?", "What does it cost?", "When does it start/stop?", "Can I undo it?",
       "Who must approve?", "What do members see?", "How do I test it?", "What happens if I leave this empty?"
Findings:
| # | Where | What is wrong | Severity (blocker / major / minor) | Fix | Owner |
Scores: axes 1,2,4,5,6,8 = _ _ _ _ _ _ ; decision-readiness = _/3 ; hard fails = none
```
Severity: blocker = user can lose money, reach or data without being told; major = a decision needs docs;
minor = polish.
