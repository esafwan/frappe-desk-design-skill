# Designing and styling any Frappe v16 form

For: any form in Happiol - DocType form view, Single settings form, dialog / quick entry, web form, island (Vue)
form, child-table grid editing. Written to be followed in order. STOP = ask the coordinator (Opus).

Part A is thinking (fill the worksheet before touching layout). Part B is building and styling. Part C is
verification. Part D has three filled worksheets. Do not skip A: a form built without a written brief is REVISE.

This file does not repeat other references; it points to them:
- Form layout numbers (tabs, sections, columns, fold budget): `surface-rules.md` "Form" and "Settings page".
- Labels, help text, errors, buttons, number formats: `copy-rules.md`.
- Build rungs and extension points: `decision-tree.md`. Tokens and theme pipeline: `desk-theme-css.md`.
- Capture protocol and rubric scoring: `process.md`; verdict/brief formats: `templates.md`.
If this file and one of those disagree, those win; report the conflict.

---

# Part A - Think first: the form worksheet

## A0. Steps (do them in order)

1. Open the real form on the bench (seeded record AND a new record). Screenshot 1440 light. No critique from JSON.
2. Export the field list: `bench --site happiol-test.localhost execute frappe.get_meta --args "['<DocType>']"`
   is noisy; prefer reading `happiol/happiol/doctype/<dt>/<dt>.json` (`field_order` + `fields`).
3. Fill A1-A9 below into the form brief template (A10). Every field of the DocType gets one row in the field table.
4. STOP-and-verify: the brief has a purpose, a primary user, a primary action and a row for every field. If any
   is blank, you are not ready to design.
5. Only then go to Part B.

## A1. Purpose (pick exactly one; it drives everything else)

| Purpose | Example | Layout consequence |
|---|---|---|
| Create-once | New member at the counter, new reward | Short: required fields only up front, rest after first save (`depends_on: eval:!doc.__islocal`) |
| Edit-often | Member profile, campaign draft | First tab = the edited fields; read-only facts in a summary strip on top |
| Review-and-approve | Adjustment request, erasure request | Facts first (read-only text), decision last; Approve/Reject as the primary action, Save hidden |
| Configure-once settings | Loyalty / Program Settings | Current state first; grouped by outcome; safe defaults; danger zone isolated (`surface-rules.md` Settings) |
| Read-only record | Ledger entry, audit log | No inputs at all: render as a record view (values as text), no Save, actions in the menu |
| Transaction with line items | Bill, redemption | Header (who / when) -> lines grid -> totals strip; totals computed, never typed |

Mixed purposes (e.g. edit-often + configure) = split by tab, one purpose per tab, ordered by frequency.

## A2. User (fill all four)

- **Role**: cashier / store manager / owner / admin / API client. Name the Frappe role.
- **Frequency**: many times a day / weekly / once at setup.
- **Expertise**: first week / trained / expert. Cashiers are always "first week".
- **Device + context**: counter tablet 1024 touch, owner phone 390, admin desktop 1440. Hurry level (queue at
  the counter = seconds).
Rule of thumb: frequent + hurried + novice -> fewest fields, biggest targets, no tabs on the create path.

## A3. Data type per field (control, width, placement, validation, copy)

Classify every field into one row. Then apply that row. "Width" is in a 2-column section (half = one column).

| Data type | Frappe control | Width | Placement | Validation | Copy / display |
|---|---|---|---|---|---|
| Identity (name, title, code) | Data, set `title_field` | Half; full if it is the only title | First field of the first section | Required, trimmed, unique where it matters | Label = business noun ("Name"); never show naming series |
| Contact (phone, email) | Data `options: Phone`/`Email` | Half | Next to identity | Format check with example in the error ("+91 98765 43210") | Placeholder shows the format |
| Money | Currency (`options` = currency field) | Half, right-aligned tabular | Totals in a summary strip, inputs near what they price | `non_negative: 1` unless refunds | Format via currency formatting / `la_money.js`; never a hard-coded symbol |
| Quantity / count | Int / Float, `non_negative` | Half or grid column | With the item it counts | Min/max in controller, message names the limit | Unit in the label: "Expiry (days)" |
| Date / time | Date / Datetime / Time | Half | Near the thing it schedules | Range checks (end >= start) | Show relative hint in help or summary ("in 12 days"); read-only dates as text |
| Enum / status | Select; <= 5 options and frequent -> segmented control (rung 3, `la.page.segmentedHtml`) | Half | Status never as an input: it goes to the page-head indicator | Options are business words; default set | One vocabulary (`copy-rules.md` status words) |
| Boolean | Check | Half; group related checks in one column | Phrase as the "on" state | - | "Send birthday message" |
| Long text | Small Text / Text / Text Editor | Full width | End of its section | Length limit if a channel limits it (SMS) | Help says where the text appears |
| Link | Link (+ `show_title_field_in_link` on the target) | Half | Where the user picks it in the task | `link_filters` / `get_query` so only valid rows show | Shows the title, never the ID |
| Table (line items) | Table, <= 5 `in_list_view` columns | Full | Its own section, after the header | Row-level validate in controller | Empty grid hint (A6) |
| Attachment / image | Attach / Attach Image | Half | Its own section near the end unless it is the identity (logo, avatar) | Type and size check | Say what it is used for |
| Secret / credential | Password (masked), never Data | Half | Isolated "Connection" section with a Test button | Test connection shows a visible result | Never echo the value; help says where to get it |
| Computed / read-only | `read_only: 1` -> rendered as `.control-value` text | Summary strip (HTML field via shared builder) | Top of the form or the totals strip | Server computes; never client math | Text, not a disabled input |
| System / audit (owner, amended_from, idx, JSON, flags) | Keep in DocType | - | `hidden: 1` or an "Advanced" tab | - | Never shown to cashiers |

## A4. Field relevance (show / collapse / hide / drop)

For each field write one verdict (reuse SKILL.md triage words):
- **Must** - needed in most visits or to finish the job. Visible, first tab, top of its section.
- **Good** - occasional. Collapsible section (collapsed), later tab, or after first save.
- **Conditional** - only relevant after a choice: `depends_on` (and `mandatory_depends_on`).
- **Default** - user never needs to change it: give it a `default`, then hide or collapse it.
- **Drop** - never set, duplicated, derivable, internal: `hidden: 1` or delete the field.
STOP-and-verify: count Must fields. More than 8 on one screen at 1440x900 = redesign the grouping (`surface-rules.md`).

## A5. Grouping and order

1. Order fields by the user's task sequence (what they fill first), never by DB / `field_order` history.
2. Section = one decision ("Who is this member", "How points expire"). Max ~6 visible fields per section.
3. Columns: 1 or 2, never more for inputs. Both columns end within 1-2 rows of each other.
4. Tabs only when > 2 sections serve different tasks (or > ~20 visible fields). Tab named for the task.
5. Primary action: one. Top-right page-head button (Save, Submit, or the workflow verb). Status: the page-head
   indicator, never a Select field in the body.

## A6. States (write one line for each)

- **New / empty record**: which fields show, what is prefilled, what appears after first save.
- **Filled record**: what the eye lands on first (summary strip or title).
- **Loading**: forms render server-side meta; only custom HTML/Vue fields need a skeleton (`la.page.skeletonHtml`).
- **Error**: mandatory missing (Frappe "Missing Fields" dialog + `.has-error` on the control); server validation
  message text per `copy-rules.md` Errors.
- **Empty grid**: a hint that names what a row is ("Add a line for each item on the bill").
- **No permission / read-only**: what a role without write sees (A9).

## A7. Copy

Follow `copy-rules.md`. Form-specific: label <= 4 words, sentence case; help text one sentence, consequence or
example; button = verb + object; section heading = the decision in plain words; no walls of text (a section
intro > 2 lines becomes a callout via `la.page.calloutHtml` or is cut).

## A8. Save model

| Choice | When | Notes |
|---|---|---|
| Explicit Save (Frappe default, Ctrl+S) | Almost always | "Not Saved" badge (`.page-head .es-badge`, verified) is the dirty indicator; keep it |
| Submit (submittable DocType) | Records that become immutable (bills, ledger) | Submit is the primary after save; Cancel/Amend in the menu |
| Workflow verb | Review-and-approve | Approve/Reject as buttons; hide Save for the approver |
| Autosave | Only islands / Vue fields with their own state | Must show "Saving... / Saved" and handle conflict; never on stock forms |
| Destructive (delete, void, erase) | Menu item, never the primary | `frappe.confirm` text names the consequence (`copy-rules.md`) |

## A9. Permissions

- List which roles read and which write. Fields only one role needs: `permlevel` 1+ (other roles do not see or
  cannot edit them), not JS hiding.
- A read-only viewer sees values as text (`.control-value`), no empty inputs, no Save.
- Never rely on `depends_on` for security; it is display only.

## A10. Form brief template (copy, fill, put in the verdict or the worker brief)

```
FORM BRIEF - <DocType> (<form kind: doctype | single | dialog | web form | island | grid>)
Route: /app/<slug>[/<name>]          Bench evidence: <screenshot paths>
1 Purpose: <one of A1>  (secondary tab purposes: <...>)
2 User: role=<...>; frequency=<...>; expertise=<...>; device=<1440|1024 touch|390>; hurry=<...>
3 Primary action: <verb + object>; status shown as: <indicator words>
4 Save model: <explicit | submit | workflow | autosave>; destructive actions: <... + confirm text>
5 Layout:
  Tab <name> (task: <...>)
    Section "<decision>" (<1|2> col): <field>, <field>, ...
    Section "<decision>" collapsible=<0|1>: ...
  Summary strip: <computed facts>
6 Field table:
  | field | data type (A3) | verdict (A4) | control | width | depends_on / default | help text |
7 States: new=<...>; filled=<...>; error=<...>; empty grid=<...>; read-only role=<...>
8 Build rung (decision-tree.md): <1-5> because <...>
9 Acceptance: rubric targets (axes 1,2,3,12,13,14,15 = 3), Part C checklist all ticked
```

---

# Part B - Build and style (Frappe v16, Quiet Ledger)

## B1. DOM map (probed on happiol-test.localhost, 2026-12-18)

Routes: `/app/<slug>` redirects to `/desk/<workspace>/<slug>/<name>` (e.g. `/desk/happiol/loyalty-member/LA-MEM-00180`);
Single `/app/loyalty-settings` lands on `/desk/program-settings`. The active tab is in the hash (`#profile_tab`).
V = verified on the live DOM (Loyalty Member new + saved, Program Settings, ToDo quick entry). U = not seen on a
probed screen: probe before writing CSS for it (`desk-theme-css.md` §2 snippet).

| Region | Selector | V/U | Live facts (light) |
|---|---|---|---|
| Page head (sticky) | `.page-head` | V | sticky top 0, h 49 |
| Breadcrumb | `.es-breadcrumbs__item`, `[aria-current="page"]` | V | h 32 |
| Title | `.page-head .title-text` | U | not matched in v16 head; find the title node with `outerHTML` before styling |
| Status / dirty indicator | `.page-head .es-badge` (`data-theme`) | V | "Not Saved" = orange badge; saved status green |
| Old indicator | `.indicator-pill` | U (not present on probed forms) | |
| Primary action | `.page-head .primary-action` | V | h 28, radius 8, solid dark |
| Icon actions (menu, etc.) | `.page-actions .es-button` | V | 28x28 subtle |
| Tabs | `.form-tabs-list .nav-link`, `.nav-link.active` | V | h 41; hidden tabs exist in the DOM (not clickable, `display:none`) |
| Form body | `.std-form-layout .form-page` | V | w 840 at 1440 with sidebar |
| Section | `.form-section.card-section` | V | radius 12, border `--border-color` |
| Section head / collapsible | `.section-head`, `.section-head.collapsible`, `.section-head.collapsed`, `.collapse-indicator` | V | head h 51 |
| Section body / column | `.section-body`, `.form-column` | V | 2 cols = 403 each at 1440 |
| Control wrapper | `.frappe-control[data-fieldtype="<Type>"][data-fieldname="<f>"]` | V | |
| Label / required | `.control-label`, `.control-label.reqd` | V | required star is a `.reqd` pseudo |
| Input | `.control-input .form-control` | V | h 28 (`--input-height`), bg `--control-bg`, radius 8 |
| Read-only value | `.control-value` | V | bg `--disabled-control-bg` (#f8f8f8), radius 8 |
| Help text | `.help-box` | V | muted, 1-2 lines |
| Link / Select | `[data-fieldtype="Link"] input`, `[data-fieldtype="Select"] select` | V | same as input |
| Check | `[data-fieldtype="Check"] input` | V | 14px box |
| Password | `[data-fieldtype="Password"] input` | V | masked input, same box |
| Long Text | `[data-fieldtype="Long Text"] textarea` | V | h 300 default: cap it or use Small Text |
| Attach Image | `[data-fieldtype="Attach Image"]` | V | h 102 |
| Currency / Date / Datetime input | `[data-fieldtype="Currency"] input`, `[data-fieldtype="Date"] input` | U | in meta but not visible on probed tabs |
| Text Editor | `.ql-editor` | U | |
| Grid | `.form-grid`, `.grid-heading-row .col`, `.grid-row`, `.row-index`, `.grid-static-col`, `.grid-row-check`, `.grid-empty`, `.grid-footer`, `.grid-add-row` | V (Program Settings allowlist) | empty grid h 43 centered text; add-row button 74x28 |
| Grid row open button | `.grid-row .btn-open-row` | U | needs a grid with rows |
| Right sidebar | `.layout-side-section` > `.form-sidebar` | V | sticky top 48 on records; below content at 1024/390 |
| Timeline / comments | `.new-timeline`, `.comment-box` | V | |
| Form dashboard | `.form-dashboard` | V | h 0 when empty; check it does not leave a gap |
| Error state | `.frappe-control.has-error`, `.has-error .form-control` | V | border turns red-pink; label colour unchanged |
| Missing-fields dialog | `.modal.show .msgprint` | V | "Missing Fields ... Name is required." |
| Dialog / quick entry | `.modal.show .modal-dialog .modal-content`, `.modal-header .modal-title`, `.modal-body .frappe-control`, `.modal-footer .es-button` | V (ToDo quick entry) | footer buttons are `.es-button`, not `.btn-primary` |
| Web form | `.web-form` etc. | U | portal page; not probed |
| Island form | inside `.frappe-island` shadow root | U | probes cannot see into it (`desk-theme-css.md` §5) |

## B2. Token map per control (never hex in Happiol CSS)

| Property | Token | Live value light / dark |
|---|---|---|
| Input background | `--control-bg` | #f3f3f3 / #292929 |
| Input height | `--input-height` | 28px |
| Borders, section card | `--border-color` | #ededed / #242424 |
| Read-only / disabled | `--disabled-control-bg` | #f8f8f8 / #1f1f1f |
| Focus ring | `--la-focus` (box-shadow: 2px surface gap + 2px ring) | ring #004880 / dark ring #0a2e5c |
| Error | `--la-danger` | #941f1f / #ffc1c1 |
| Buttons | `.es-button` vars `--bt-*` (`desk-theme-css.md` §2) | |

Rules:
1. Change the token, not the selector (`desk-theme-css.md` §1). New token = escalate.
2. Focus: every focusable control shows `--la-focus` on `:focus-visible` with >= 3:1 against its background.
   Live finding: a programmatic `.focus()` on `.form-control` showed `box-shadow: none` and only a darker border.
   Measure with `scripts/focus_capture.cjs` (real Tab key); if still none, this is HF-A2 -> fix in the foundation.
   Dark ring #0a2e5c on #171717 is likely below 3:1 - measure before passing (U).
3. Error: control border and the help/error text in `--la-danger`; label stays readable; message says the fix.
4. Read-only: text on `--disabled-control-bg` or plain text, never a greyed input with a caret.
5. Money: `text-align: right; font-variant-numeric: tabular-nums` (not default: live Currency inputs not probed).
6. Dark mode: inherit from `[data-theme="dark"]` tokens only; verified that inputs, sections and page head switch.

## B3. Widths: 1024 and 390

Verified: at 1024 form columns are 334 px each and the sidebar moves below the content; at 390 columns stack to
one (314 px), page `scrollWidth` = viewport (no horizontal scroll), primary action stays in the head.
- At 390 the right sidebar content renders after the form: drop sidebar items that are noise (`surface-rules.md`).
- Grids at 390: the grid scrolls inside its own `overflow-x: auto` wrapper (verified `auto`); keep <= 3
  `in_list_view` columns with `columns` widths summing to 10 so it fits without scrolling where possible.
- Touch (counter, 1024): targets >= 44 px is a counter rule; desk inputs stay 28 px. Counter forms are islands.

## B4. Child-table grid rules

1. `in_list_view` <= 5 columns (<= 3 if the form is used at 390); set `columns` so they add to 10.
2. First column = what the row is (item, reward), last = the money / quantity, right-aligned.
3. Computed columns `read_only`; row totals and grand totals computed server-side in `validate`.
4. Empty grid: the parent field `description` says what one row is. Never ship a bare "No Data" grid.
5. Rows that need > 5 fields: edit in the row form (`.btn-open-row`), not a wider grid.
6. Sort/insert/delete rights: `allow_bulk_edit` off unless power users need CSV paste.

## B5. Build path for forms (pick the first that reaches 3)

| Rung | Use when | Triggers to move up |
|---|---|---|
| 1 Native JSON | Order, tabs, sections, columns, labels, help, `depends_on`, `collapsible`, `read_only`, `hidden`, `permlevel`, defaults | Stock control cannot show it (segmented enum, summary strip) |
| 1b Property Setter / Custom Field fixture | Same, on a stock / ERPNext DocType we do not own | Never fork the stock JSON |
| 2 Theme token | A look problem on EVERY form (input height, focus ring, section radius) | Never for one form |
| 3 Shared component in an HTML field | Read-only summary strip, callout, preview, segmented enum bound by one `frm.set_value` | Real client state, multi-step, live preview |
| 4 Vue Component field / island | Builders, editors, reactive previews, counter touch forms | A whole app surface -> 5 Studio |
Write the reason in the brief ("rung 1 cannot reach 3 on axis X because ...").

## B6. Changing layout deterministically

1. Edit `happiol/happiol/doctype/<dt>/<dt>.json`: reorder `field_order`; add `Tab Break` / `Section Break` /
   `Column Break` fields with fieldnames `<topic>_tab`, `<topic>_section`, `<topic>_cb`; set `label`,
   `collapsible`, `collapsible_depends_on`, `depends_on`, `mandatory_depends_on`, `read_only`, `hidden`,
   `description`, `default`.
2. Stock DocType: Property Setter (`field_order`, `hidden`, `collapsible`, `insert_after` for Custom Field) in
   `happiol/fixtures/`, exported via `hooks.py` fixtures.
3. Apply: `bench --site happiol-test.localhost migrate` (from `~/frappe/benches/happiol`), hard reload.
4. Form JS (`<dt>.js`) only for behaviour: `set_query`, `toggle_display` for runtime state that `depends_on`
   cannot express, rendering an HTML field through the shared builder, custom buttons.
DON'T: move DOM nodes with jQuery, inject `<style>` per form, hide fields with CSS, set `hidden` from JS on
`refresh` for things the JSON can express, or edit Customize Form on the bench without exporting it.

## B7. Per form kind

- **Single settings**: same JSON rules; status panel first (HTML field, shared builder); credentials in a
  "Connection" section with Test button; danger zone last.
- **Dialog / quick entry** (`frappe.ui.Dialog`, `quick_entry: 1`): <= 5 fields, all Must; `primary_action_label`
  = verb + object; secondary "Edit full form" only if the full form adds real value. Fields from `allow_in_quick_entry`.
- **Web form** (U): portal styling is outside desk tokens; judge with the touch profile in `process.md`.
- **Island form**: `La*` components, Tailwind token utilities, same labels/help/error rules; probe inside the
  shadow root via `el.shadowRoot.querySelector` in your script.

---

# Part C - Verification checklist (tick every line; evidence = file path or probe number)

```
[ ] Brief (A10) written and every DocType field has a row
[ ] Screenshots: 1440 light, 1440 dark, 1024 light, 390 light - for a NEW record and a FILLED record
[ ] Fold at 1440x900: <= 8 Must inputs, primary action and status visible
[ ] desk_probe.js hard_fails empty at 1440/1024/390; fingerprint_diff vs baselines/form-<w>.json within tolerance
[ ] No orphan field; columns end within 1-2 rows; no empty section or empty .form-dashboard gap
[ ] Keyboard: Tab order follows visual order through the first tab; focus_capture.cjs shows a ring >= 3:1 (light + dark)
[ ] Required-field error: save empty -> message names the fields; .has-error border uses --la-danger
[ ] Long text: paste 2,000 chars -> no horizontal scroll, textarea capped, no clipping
[ ] Read-only role: values render as text, no Save, no empty inputs
[ ] Grid: empty hint, add row, 3 rows filled, 390 width without page scroll
[ ] Dialog forms: open, Esc closes, primary is verb + object
[ ] Copy: sentence case labels, help is consequence/example, all strings in __()
[ ] Changes are in DocType JSON / fixtures / tokens only; rg for hex or <style> in the diff is empty
[ ] Rubric scored (process.md) and verdict recorded (templates.md)
```

---

# Part D - Worked worksheets

## D1. Loyalty Member (edit-often, also created at the counter)

```
FORM BRIEF - Loyalty Member (doctype)
1 Purpose: edit-often (profile); create-once at the counter goes through the counter island, not this form
2 User: Loyalty Manager / store staff; daily; trained; desk 1440 and owner phone 390; low hurry on desk
3 Primary action: Save; status shown as page-head badge Active / Paused (never a Select in the body)
4 Save model: explicit; destructive: "Erase member data" in menu -> confirm "Points history stays, personal data is removed."
5 Layout:
  Tab Overview (task: see and fix who this member is)
    Summary strip (HTML field, la.page.kpiHtml): points balance, tier, last visit (relative), lifetime spend
    Section "Who this member is" (2 col): Name*, Mobile*, Email, Birthday | Loyalty program*, Store, Tier (read-only text)
  Tab Messages & consent: consent checks (one column), preferred channel (Select <= 4)
  Tab Rewards & offers: open rewards grid (read-only, 3 columns)
  Tab Advanced (last): referral code, external ids, API source - collapsed, permlevel 1
6 Field table (excerpt):
  | full_name | identity | Must | Data | half | - | - |
  | mobile_no | contact | Must | Data Phone | half | - | "Used to find the member at the counter." |
  | loyalty_program | link | Must (default = only programme) | Link | half | default | - |
  | points_balance | computed | Must | summary strip | - | read_only | - |
  | naming_series | system | Drop | hidden | - | - | - |
7 States: new = Overview with 4 Must fields only, other tabs depends_on !doc.__islocal; error = "Name is required" (live dialog);
  read-only role sees text values
8 Rung: 1 (JSON) + 3 (summary strip via shared builder in HTML field)
```
Live evidence: today the saved record has 5 visible tabs plus hidden ones and an empty `.form-dashboard`; the new
record shows 5 controls in 2 sections - matches the Must budget.

## D2. Loyalty Settings / Program Settings (configure-once by owner)

```
FORM BRIEF - Program Settings (single)
1 Purpose: configure-once settings
2 User: owner / admin; at setup then rarely; novice to loyalty terms; desk 1440, sometimes phone 390
3 Primary action: Save; status: status panel "Live / Rehearsal", what is connected, what is missing
4 Save model: explicit; danger zone (reset programme, live mode) with consequence confirm
5 Layout (today 14 tabs - too many; target <= 5, grouped by outcome):
  Tab Earning (points, limits, expiry) | Tab Messages (messaging, OTP, digest) | Tab Brand (logo, colours)
  | Tab Safety (fraud, allowlist, limits) | Tab Advanced (region, plan, standalone, gifting, raw JSON)
  Each tab: sections per outcome, help per section, credentials in "Connection" with Test button
6 Field table: every field; Long Text JSON fields -> Advanced, collapsed (live textarea is 300 px tall)
7 States: fresh site works with defaults; empty allowlist grid hint "Add a number that can always earn points.";
  secrets masked (Password, verified)
8 Rung: 1 for regrouping; 3 for the status panel
```

## D3. Bill with line items (transaction) - DocType name U, adapt to the real one

```
FORM BRIEF - <Bill DocType> (doctype, submittable)
1 Purpose: transaction with line items
2 User: cashier (counter island) and manager (desk corrections); many per day; desk 1440 for corrections
3 Primary action: Submit (after Save); status badge Draft / Submitted / Cancelled
4 Save model: submit; Cancel + Amend in menu; "Void bill" confirm "Points earned on this bill are taken back."
5 Layout:
  Section "Bill" (2 col): Member* (Link with title), Store* | Bill date* (default today), Bill no.
  Section "Items" (full): grid item | qty | rate | amount (amount read-only, right-aligned)
  Totals strip (HTML field): subtotal, discount, total, points earned - computed in validate
  Section "Notes" collapsible: remarks
6 Field table: totals = computed (never inputs); currency on every money field; idx/amended_from hidden
7 States: empty grid hint "Add a line for each item on the bill."; error on zero lines names the fix
8 Rung: 1 + 3 (totals strip); counter entry stays the counter island
```
Check before using D3: no happiol DocType with a visible line-items grid was found on the probed screens (only
Program Settings allowlist and a hidden Loyalty Member table); confirm the real bill / redemption DocType name.
