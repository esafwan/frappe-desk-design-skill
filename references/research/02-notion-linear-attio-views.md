# 02 Notion / Linear / Attio: list and database views, filters, saved views, inline edit

Sources: Linear docs (display-options, filters), linear.app/now/how-we-redesigned-the-linear-ui, Notion help (views-filters-and-sorts), Attio help (create-and-manage-table-views, filter-and-sort-views), Shopify Polaris IndexFilters/IndexTable, saasui.design table patterns. No public row-height numbers from these vendors; the pixel values at the end are working defaults for us, labelled as such.

## Model
- A **view** = layout + filter + sort + group + visible properties. It never changes the data. One object, many views (table, board, timeline, calendar, gallery, chart).
- Per-view settings: changing one view does not touch the others.
- **Personal-by-default, share on purpose**: Linear (changes are yours; "Set as default" for workspace; "Reset to default"), Notion and Attio ("Save for everyone", "Save as new view", "Discard changes"). A modified-but-unsaved state is visible (dirty indicator + Save / Discard).
- Polaris IndexFilters: saved views are **tabs** above the table (All, Active, VIP...). Persist stable backend values (`status=active`, `sort=updated-desc`), never labels or tab index. On filter edit either mark the tab modified or fall to a custom query.

## Filter UX
- Filter button + keyboard `F` (Linear). Type-ahead on property names ("quick filters") instead of drilling category menus. Cmd/Ctrl+K command palette.
- Applied filters render as removable chips: `Stage is Lead` (property, operator, value editable independently). Operators change per type (is / is not / any of / contains / before / after).
- Simple first, **advanced builder second**: AND/OR with nested groups behind "Advanced filter". Attio: filter groups. Notion: advanced filter with AND/OR.
- Filters change **which** rows show; Display options change **what** shows. Keep the two separate (Linear Shift+V: layout, grouping, sub-grouping, ordering, display properties, show empty groups).
- Layout switch is a toggle on the same data (Linear Cmd+B list/board). Board columns = group-by of any single-select. Sub-grouping makes swim-lanes; group headers stay sticky.
- URL reflects the main filters, so views are linkable.
- New record created while a filter is active inherits the filter values (Notion): filter `Tier = Gold` then "New" pre-fills Gold.
- Natural-language filter (Linear AI filtering) is optional sugar over the same chip model.

## Table behaviour (Attio, Notion, Airtable)
- Columns: add, hide, drag-reorder, resize, relabel header without renaming the field; per-type formatting (date/number/currency).
- Footer aggregates per column (count, sum, empty/filled).
- **Inline edit**: click cell to edit in place, Enter saves, Esc cancels, arrows move between cells, Cmd+C/V copy-paste across cells (type must match), shift/drag multi-select then paste for bulk edit; toast on save. Click row title opens a **side peek panel**; edits in the panel update the table behind it. Full page via expand.
- Row selection shows count + bulk bar in place of the filter bar (Polaris): verb+noun actions ("Add tag", "Export"), confirm destructive with the row count, offer Undo. Sticky header, sticky filter bar, sticky bulk bar.
- Left-align text, right-align numbers, give width to the most-used columns, push secondary data to the peek panel. Avoid "20 equal columns".
- Loading = skeleton rows (layout stable), not a spinner. Pagination for audit/reference ("Page 3 of 40"), virtualised scroll for monitoring.
- Persist the last-used view per user so people return to their working set.

## Chrome (Linear 2024 redesign)
- Inverted-L chrome (sidebar + top bar) kept calm: reduced visual noise, tighter hierarchy, icons/labels/buttons aligned vertically and horizontally.
- Theme from 3 inputs (base colour, accent, contrast) in LCH (perceptually uniform). Elevation steps: background, foreground, panel, dialog, modal. Limited blue in chrome so the UI stays neutral. Inter Display for headings, Inter for text. Text and neutral icons slightly darker (light mode) for contrast.
- Peek panels for meta properties on the side; 5 display modes: list, board, timeline, split, fullscreen.

## Working defaults for Happiol (our choice, not vendor-published)
- Row height 36px comfortable / 28px compact; header 32px; cell padding 8-12px horizontal; table font 13px, header 12px/500 secondary; filter bar 40px; chips 24-28px tall radius 6px.

## Rules to steal
- Every list gets: tabs of saved views, chip filters, display (columns) menu, search, and a bulk bar. Same component everywhere.
- Personal changes are non-destructive; "Save for everyone" / "Save as new" / "Discard" are explicit.
- Filter chips with editable operator; advanced AND/OR is a second layer.
- Separate Filter from Display options.
- Click a row opens a peek panel (not a page nav) for quick edit; full page is one click further.
- Inline edit with Enter/Esc/arrow keys; save feedback = toast, never a modal.
- New-record pre-fills from active filters.
- Bulk bar replaces the filter bar while rows are selected; show count; undo.
- Skeleton rows, sticky header, right-aligned numbers, 6-8 default columns max.
- Persist last view per user; make views linkable by URL.
