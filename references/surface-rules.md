# Surface rules

Numbers are at the 1440x900 judging viewport. "Fold" = first 900px of the content area below the page head.

## Form (DocType form view)

**Structure**
- First tab = the job of the record (what a user does in 80% of visits). Tab named for that job, not "Details".
- Tabs only when visible fields > ~20 or the record serves distinct jobs/roles (setup vs operations vs audit).
  Max 5 tabs. Never a tab with < 4 fields. Order tabs by frequency. "Settings"/"Advanced"/"Audit" last.
- Sections: a section has >= 3 fields or a strong semantic reason (e.g. "Danger zone"). A heading only when it
  adds meaning; untitled section breaks are allowed only to change column count.
- Columns: inputs in 1 or 2 columns. 3 columns only for short read-only facts. Long text, tables, HTML/Vue
  fields span full width. Both columns of a section end within ~1-2 rows of each other; otherwise reflow or use
  1 column. A single field in the right column = dead space -> reflow.
- Collapsible (`collapsible: 1`) for good-to-have groups; collapsed by default unless it has a value the user
  must see. `collapsible_depends_on` to open when relevant.
- Progressive disclosure: `depends_on` so a field appears only when its parent choice makes it relevant
  (e.g. "Expiry days" after "Points expire" is on). `mandatory_depends_on` instead of always-mandatory.
- Above the fold: <= 8 must-have inputs, the primary action, and status. Required fields first in their group.
- Read-only computed facts (balance, tier, last visit) -> a summary strip at the top (shared component via
  HTML/Vue Component field), not a column of disabled inputs.
- Child tables: <= 5 visible columns (`in_list_view`), the rest in the row form; a sensible empty row hint.
- Drop: naming series shown to users, `amended_from`, internal flags, duplicated link titles, raw JSON.
- Sidebar/timeline: keep assignment/comments only where collaboration happens; otherwise they are noise.

**Actions**
- One primary (Save/Submit or the workflow verb). Custom actions grouped under one menu ("Actions") unless one
  is the primary job, then it is the primary button and Save is implicit/secondary.
- Destructive actions in the menu with confirmation text that names the consequence.

## List view

- Columns: title (subject), status indicator, 2-4 decision columns (what you scan to pick a row: amount,
  balance, tier, last activity, owner). <= 6 total at 1440. Dates relative ("3 days ago") unless exact matters.
- Title field set (`title_field`, `show_title_field_in_link`) so rows never show raw IDs (`LA-MEM-00012`).
- Indicators: `get_indicator` with business words and semantic colour (green done/active, orange needs action,
  red problem, grey inactive). Never colour alone: the word is always there.
- Filters: <= 3 standard filters (`in_standard_filter`) that match real questions; the rest via saved views/
  sidebar group-by. Default filter/sort = the most useful slice (e.g. active members, newest first).
- Saved views (List View Settings / user filters) for recurring questions: "Needs attention", "This week".
- Bulk actions: only meaningful, safe ones; remove irrelevant stock ones via list settings where possible.
- Row design: 1 line; secondary info in muted text; numbers right-aligned tabular; no wrapping titles.
- Empty: why it is empty + the create action (+ import when relevant). Filtered-empty says "No results for
  these filters" + clear-filters action.
- Report view (`/view/report`) only for power users; never the default for operators.

## Report (query / script report)

- Filters in one row; required filters have defaults that return useful data on first load (e.g. last 30 days).
- Summary row (shared KPI component / report summary) above: 3-5 numbers that answer the report's question.
- Chart only when trend or comparison is the point; axis labels never clipped; palette `--la-chart-*`; prefer
  `frappe.ui.chart` (frappe-ui charts island in v16).
- Table fills the card width; column labels business words; numbers right-aligned with units in the header;
  totals row when sums mean something. Max ~8 columns visible; the rest behind "Pick columns".
- Empty/no-filter state explains which filter to set.

## Workspace

Order, top to bottom:
1. **Hero KPI band**: 3-5 number cards in one row, each answering "is it good or bad?" (value + period + delta
   with direction semantics). No card without a period. No vanity numbers.
2. **Needs attention**: actionable rows (count + label + route) - only when non-empty; when empty, nothing
   (not a "Nothing to see" box) unless the absence is itself reassuring and important.
3. **Primary actions**: 2-4 shortcuts that DO things ("Add member", "Issue reward"), not "Loyalty Member" links.
4. **Charts**: max 2, each tied to a decision.
5. **Links/cards**: grouped navigation for less frequent pages; <= 4 cards, <= 6 links each; nothing duplicated
   from the sidebar.
Rules: no empty cards, no placeholder blocks, no onboarding block after go-live, no heading without content,
balanced rows (cards in a row have equal height; partial rows avoided), every block has loading/empty/error.

## Settings page (Single DocType or custom settings Page)

- Show current state first (status panel: "Live / Rehearsal", what is connected, what is missing).
- Group by outcome ("Earning points", "Messages", "Members' privacy"), each group with a one-line description of
  what it changes for customers/staff.
- Defaults are safe and pre-filled; a fresh site works without visiting settings.
- Dangerous or irreversible switches isolated ("Danger zone" / confirm dialog) with consequence text.
- Long settings: left anchor nav or tabs per outcome; never a 60-field scroll.
- Integration credentials: masked, with "Test connection" next to them and a visible result.

## Dashboard / desk Page

- One question per page; answer first (KPIs), then why (chart), then what (table/actions).
- Shell: `la.page.shell(page, {title, subtitle, primary, actions})` or a "Frappe UI" page island; content
  width `--la-page-max`; no per-page max widths.
- Filters/scope (date range, programme) in one bar, persisted per user.

## Custom HTML Block (workspace)

- Thin mount: html is one mount div; script requires the shared library and calls one renderer; no `<style>`
  except the shared adopt call (see component-architecture.md). Data from one whitelisted, role-filtered call.
- States: skeleton, empty (or render nothing when absence is fine), error with retry.
- Height is stable (skeleton reserves it) so the workspace does not jump.

## HTML field / Vue Component field (form)

- HTML field = read-only presentational content (summary strip, explainer, preview) via the shared builders.
- Vue Component field (v16 fieldtype) = interactive widget bound to the doc (builders, pickers, previews).
- Never raw `$wrapper.html("<div style=...>")`. Never put inputs in an HTML field that bypass the doc model.
- Full width; placed where the user needs it in the flow, not dumped at the end.

## Island / Studio page

- Island: imports `src/ui/La*` + generated preset; Tailwind token utilities only (no arbitrary values); reports
  title/actions to the desk page (ADR 0010); respects `[data-theme]`.
- Studio: frappe-ui components + Espresso/`--la-*` tokens only; same page anatomy as desk Pages; it is a
  Happiol screen and is judged by the same rubric.

## Navigation (sidebar, workspace links)

- Labels short (fit without truncation), sentence case, the same word as the destination page title.
- Group by job (Run, Members, Rewards, Messages, Insights, Setup) not by DocType. No "Overview" duplicates.
- Every entry reachable in <= 2 clicks from the Happiol home.
