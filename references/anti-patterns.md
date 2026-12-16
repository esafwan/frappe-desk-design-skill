# Anti-pattern gallery

Name the pattern in the critique (`AP-07 orphan column`) so fixes are fast and searchable. Each: what you see
-> why it hurts -> the fix.

## Information architecture
- **AP-01 Model-ordered form** - fields in DocType creation order -> the user hunts -> reorder by task flow;
  must-haves first.
- **AP-02 Everything tab** - one "Details" tab with 40 fields -> wall of inputs -> triage; job tab + collapsed groups.
- **AP-03 Tab confetti** - 6+ tabs or tabs with 2 fields -> clicks for nothing -> merge to <= 5, each >= 4 fields.
- **AP-04 Overview duplicates** - sidebar "Overview" items repeating workspace content -> two homes -> remove.
- **AP-05 DocType-named navigation** - "Loyalty Ledger Entry" as a menu label -> jargon -> "Points history".
- **AP-06 Dead-end screen** - report/list without a next action -> user stuck -> row action or primary CTA.

## Layout and density
- **AP-07 Orphan column** - right column holds 1-2 fields while left holds 8 -> lopsided, dead space -> one column
  or rebalance.
- **AP-08 One-field section** - a heading for one checkbox -> noise -> merge into a neighbour.
- **AP-09 Dead zone** - empty area > 1/4 viewport (blank chart area, short list in a tall card) -> looks broken
  -> size to content, reserve only skeleton height.
- **AP-10 Card in card** - bordered card inside bordered card -> double edges -> one border, inner uses spacing.
- **AP-11 Uneven card row** - KPI cards of different heights/widths, partial last row -> imbalance -> auto-fit
  grid with `--la-kpi-min`, equal heights, 3-5 cards.
- **AP-12 Table narrower than its card** - datatable stops short of the card edge -> unfinished look -> table
  fills the card, padding from the card token.
- **AP-13 Disabled-input facts** - read-only values shown as greyed inputs -> look editable/broken -> summary strip.

## Actions
- **AP-14 Primary soup** - several solid buttons -> no clear next step -> one primary, rest secondary/menu.
- **AP-15 Save as the only verb** - workflow doc whose real action is "Approve"/"Issue" hidden in a menu ->
  the job is the primary button.
- **AP-16 Unconfirmed destruction** - delete/void/reset without consequence text -> irreversible mistakes ->
  confirm dialog naming what happens.

## States and copy
- **AP-17 "No data"** - blank or generic empty -> user thinks it is broken -> why + one action.
- **AP-18 Spinner then jump** - content pops in and shifts layout -> feels slow -> skeleton with reserved size.
- **AP-19 Label-echo help** - help text "Enter the mobile number" under "Mobile number" -> zero value ->
  consequence/example ("Used to send the OTP and receipts. Include country code.").
- **AP-20 Enum leak** - `NOT_ASKED`, `loyal_arrow_winback`, `LA-GOLD-1-BRONZE` visible -> machine talk ->
  humanised label from a map (`la.page.humanize`, tier names), never guess.
- **AP-21 Vanity KPI** - number without period, delta or meaning ("Total records 1,204") -> no decision ->
  "Active members, last 30 days, +4% vs previous".
- **AP-22 Colour-only status** - red/green dot without a word -> inaccessible, ambiguous -> pill with text.

## Visual consistency
- **AP-23 One-off component** - a block's own pill/KPI/card markup and `<style>` -> drift -> shared builder.
- **AP-24 Literal styling** - `style="padding:6px 10px"`, hex colours, `!important` -> breaks dark mode and
  theming -> token class.
- **AP-25 Per-page restyle of Frappe classes** - `.page-x .btn {...}` -> same button differs by page ->
  foundation token or literal patch.
- **AP-26 Dark mode afterthought** - invisible borders, white cards on dark, chart text unreadable -> token pairs,
  check every after-screenshot in dark.
- **AP-27 Default Frappe chrome left on** - empty sidebar stats, "Assigned To/Tags/Like" on records nobody
  collaborates on, comment box on config docs -> clutter -> hide via form settings / customisation.

## Workspaces
- **AP-28 Link dump** - six cards of 10 links each -> sidebar duplicated -> <= 4 cards, frequent first; the
  rest stays in the sidebar.
- **AP-29 Placeholder block** - "Coming soon", onboarding after go-live, an empty chart -> distrust -> remove.
- **AP-30 Chart for decoration** - a chart nobody acts on -> noise -> remove or replace with a KPI + delta.

## Scroll and overflow (standing check 1)
- **AP-31 Double scroll** - page scrolls and a card/datatable/block inside scrolls too -> wheel gets trapped,
  content hides -> let the page be the one scroller; size inner content to fit or paginate (HF-S2).
- **AP-32 Sideways page** - a wide table, chart or fixed-width block pushes the page past 1440/1024 -> horizontal
  page scroll -> pick columns, wrap, or table scroll inside its card only below 1024 (HF-S1, HF-S3).
- **AP-33 Clipped content** - overflow hidden cuts a chart axis, a table column or a block's last row -> lost data
  -> size from the container, never hide overflow on content (HF-S3).
- **AP-34 Sticky pile-up** - page head, tab bar and filter bar all pinned and overlapping after scroll -> less
  room, covered rows -> pin one bar, offset the others with the head-height token (HF-S4).
