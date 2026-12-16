# 03 Asana / Monday: board, list, forms

Sources: Asana help (board view), Asana forum (view-level field order), monday.com support (high/low boards, cross-board automations), WorkForms setup guides (flowfam, taskrhino), vendor comparisons. Mostly qualitative; no public pixel specs.

## Views over one dataset
- Monday: Table, Kanban, Timeline, Calendar, Chart, Gantt, Map. Asana: List, Board, Timeline, Calendar, Gantt. Same items; members pick their own view without altering structure. Too many views or columns confuses teams.
- Asana: board columns = list sections. Board can "Group by" a single-select custom field so columns follow field options, not hand-made sections (stage = field, not a folder). Fields are configured **per view** (visibility + order), so List shows many columns while Board cards show 3-4.
- Board card anatomy: title, assignee avatar, due date, 1-3 key fields, optional colour by field / cover image. Add a field or change a value straight from the card. Section "..." menu: add rule, rename, delete (only when empty), add section.
- Monday: 30+ column types (status, people, date, timeline, formula, rating, files, mirror, connect-boards). Status column is a coloured pill with a configurable label set, used as the grouping/colour spine. A case study trimmed a board to 12 columns by turning 5 text columns into dropdowns and merging 3 dates into one timeline column. High-level boards hold projects (People + Timeline); low-level boards hold tasks.
- Rules/automations as sentences: "When status changes to Done, notify owner and move item to the next group". Trigger / condition / action, builder is a fill-in-the-blank sentence with dropdowns. Cross-board automations need matching column types.

## Forms (monday WorkForms, Asana forms)
- Form is a front door to a board: **each question writes one column**; design the board first. Mirror/Formula/Auto-number columns can't be questions. One form per board.
- Keep intake forms under ~15 questions (a vendor reports 20-30% fewer submissions beyond that; anecdotal). Use conditional logic to show follow-ups only when relevant.
- On submit, "item created" automations route, assign owner, notify. Confirmation screen states what happens next.
- Question types map to field types (dropdown, date, people, file), so data lands clean.

## Rules to steal
- One dataset, several views; per-view column visibility so the board card stays light and the table stays rich.
- Stage/status is a single-select field with coloured pills; the board is just group-by on it.
- Card = title + owner + date + 1-3 fields, nothing else; everything else in a peek panel.
- Automations phrased as sentences "When X, if Y, then Z"; same sentence shape in our campaign/journey builder.
- Prefer dropdown/select over free text; merge related fields; cap default columns around 8-12.
- Intake forms: board first, 1 question = 1 field, under ~15 questions, conditional follow-ups, route on create.
- Colour-coded status is the only high-saturation colour in a row.
