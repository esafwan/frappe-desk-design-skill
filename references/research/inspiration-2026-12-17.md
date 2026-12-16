# Inspiration sweep 2026-12-17: home/KPI, lists, records, settings, states, density

Scope: adds to files 01-06 (read those first; not repeated here). Web research only, nothing run on a bench. Each pattern: **What / Why / Frappe v16 + frappe-ui mapping**.

Provenance legend: [V] = vendor-published (docs, changelog, help centre, fetched this session). [T] = third-party teardown, treat as approximation. [OURS] = our inference, not a vendor claim. Anything touching Frappe internals still needs the bench VERIFY from file 06.

Sources fetched this session:
- Stripe Apps design, full-page, empty-state, loading patterns: https://docs.stripe.com/stripe-apps/design , /patterns/full-page-apps , /patterns/empty-state , /patterns/loading
- Linear: https://linear.app/changelog/2026-03-12-ui-refresh , https://linear.app/now/how-we-redesigned-the-linear-ui , https://linear.app/docs/filters
- Attio: https://attio.com/changelog/2026/redesigned-record-pages , https://www.saasframe.io/releases/attio-filterable-activity-timeline , https://attio.com/help/reference/managing-your-data/views/filter-and-sort-views.md
- Notion: https://www.notion.com/help/views-filters-and-sorts , layout builder summaries (simonesmerilli.com/writing/notion-layouts)
- Asana: https://asana.com/features/project-management/home , https://help.asana.com/s/article/board-view
- monday Vibe: tokens via @vibe/core/tokens (third-party summary, open-design.ai/design-system/monday-vibe)
- KPI card recipe: https://joechiang.com/blog/three-shapes-of-a-saas-dashboard [T]; Stripe home overview commentary https://www.925studios.co/blog/stripe-dashboard-design-breakdown [T]
- frappe-ui tailwind preset: https://github.com/frappe/frappe-ui/tree/main/tailwind (preset.js, tokens.js, plugin.js)

Gaps, stated plainly: Stripe publishes no engineering post on Dashboard home. Asana and monday publish no density/design-system numbers I could fetch. Linear gives no spacing values. Notion 2026 release notes not retrieved. Do not cite those as numbers.

---

## A. Workspace / home page

### A1. Overview = two-column: wide primary (metrics + charts) + narrow secondary (modules) [V Stripe]
- What: Stripe `OverviewPage` takes `primaryColumn` (summary metrics, charts) and `secondaryColumn` (distribution/meter, to-dos), each content block a titled `PageModule`. A chart block is a fixed height (docs example: 182px).
- Why: one reading path (left, big, trends) plus one glance column (right, status/next steps); modules all share one frame so the page never looks assembled.
- Map: a workspace is a 12-col block grid. Use Number Card row on top (full width), then Chart blocks 8 cols + Custom HTML Block 4 cols as the "secondary module" (open tasks, health, onboarding). Define ONE `happiol-module` frame (title row + body, 1px `--border-color`, radius token, padding 16-20px) used by the HTML block and styled onto chart/quick-list via workspace CSS, so every block shares it. Give chart blocks a fixed height (~180-220px) to stop layout jump.

### A2. KPI card recipe: label, hero number, delta chip with comparison period, sparkline, whole card clickable [T joechiang, 925studios]
- What: tiny label above, large figure, delta chip that names its comparison ("+4.2% vs last 30d"), mini sparkline, click opens the underlying report/list.
- Why: the number answers "how are we doing", the delta answers "is that good", the click answers "why". A chart supports the number and never replaces it.
- Map: Frappe Number Card already does label + number + % delta + click-through to a filtered list. Use it for counts; set the card's `filters_json` so click lands on the matching list. For sparkline cards use a Custom HTML Block (inline SVG, 24-32px high, monochrome `--ink-gray-5`) fed by one whitelisted method. Delta colour: only status meaning (green/red); neutral grey when "up is not good or bad".
- Zero is a real value: show `0` plus the period, not a dash [T setproduct].

### A3. Opinionated home, but a user-configurable widget set exists as a second tier [V Stripe, V Asana]
- Stripe lets users pick a date range, time unit, comparison range, and add/remove overview widgets under "Your overview" [T 925studios/Stripe docs commentary]. Asana Home is built from widgets (task snapshot, notepad, upcoming, recent projects, completion stats, shortcuts) that users drag and resize [V].
- Why: defaults carry 90% of users; customisation is a safety valve, not the starting point (file 01 already says fixed KPIs).
- Map: ship fixed workspaces per role (Owner, Branch manager, Marketer); rely on Frappe's per-user workspace customisation only as the valve. Put ONE global date-range control at the top of the page via an HTML block that sets a shared filter for Chart/Number Card (VERIFY dynamic filters in dashboard charts on v16 bench).

### A4. Routing to work, not just reporting: home = "needs attention" list + quick actions [V Asana, T Stripe]
- Asana Home leads with tasks and recents; Stripe home "routes users to core workflows". 
- Map: top-left of every workspace = Quick List ("Pending redemptions", "Unanswered WhatsApp replies") with count badge and a Shortcut row of 3-4 verbs ("Add member", "Issue points", "New campaign"). Keep to ≤4 shortcuts; more becomes a menu.

### A5. Tabs inside the page with URL-persisted selection; spinner lives inside the tab, never over the tab bar [V Stripe]
- What: full-page apps organise areas into tabs whose id is in the URL (`/:tabId?`), so back/forward and links work. Loading state goes inside each tab panel; never wrap `Tabs` in a loader.
- Map: where a workspace needs more than ~2 screens of content, prefer 2-4 Workspace Sidebar sub-links over one endless page (v16 workspaces have no child workspaces, use sidebar sections per file 06). For Page/Vue islands: keep tab state in `location.hash`/route.

---

## B. List views

### B1. Page header = title + ONE primary action + settings link; row click opens detail; create/edit in an overlay [V Stripe]
- Already in 01; the new bit: Stripe's `ListPage` couples search + filter + sort + pagination as one control bar above the table and passes `states.empty` / `loading` into the same component, so the states are part of the list type, not per-page code.
- Map: one `happiol_list.js` helper that every `<doctype>_list.js` calls to apply: hidden name col, curated columns, indicator, empty-state messages (B4), bulk menu. Do not let each doctype reinvent it.

### B2. Quick filters vs advanced filter: two tiers, advanced is nested AND/OR, quick is not saved into the share link [V Linear, V Notion, V Attio]
- Linear: type a property name straight into the filter box and it appears as a choice; advanced filter adds grouped AND/OR (nested); quick filters excluded from shared URLs [V]. Notion: simple filter -> "Add to advanced filter" converts; groups nest up to 3 deep; filters/sorts are personal unless "Save for everyone" [V]. Attio: Filter -> attribute -> condition -> value, "+" adds a condition, convertible to advanced [V]. Linear shipped AND/OR across search, views and dashboards on 2026-02-13 [V].
- Why: 90% of filtering is one or two conditions; the other 10% needs logic, and users should not pay complexity for the first group.
- Map: v16 list view has "quick filters" (per user, select-able) and saved filters on top, and a standard filter popover that behaves as AND-only. Promote 3-4 fields via `in_standard_filter` (status, tier, branch, date). Pre-create team-wide saved filters as fixtures (e.g. "Expiring in 30 days"). Real OR groups are not native; where needed, expose a prebuilt saved-view name rather than building a custom query UI.

### B3. Saved views as tabs; each view owns its own settings; personal vs shared is an explicit toggle [V Notion, V Attio]
- Notion: view tabs beside the database name, `+` to add, drag to reorder, overflow "{#} more..."; each view keeps its own filter/sort/layout so edits to one do not leak [V]. Tab display (name, icon, or both) is personal. Attio: all views in a list hold the same records, filters change what each view shows [V].
- Map: Frappe has saved filters (shown as a row of chips) but not view tabs with own columns; nearest: saved filter + per-user List View Settings. Our default: a small fixed set of saved filters per doctype shown first (All / Mine / Needs attention), named by user intent. Column sets differ per view: use Report view saved reports for the "wide" variant and link to it from the list's menu.

### B4. Table empty vs filtered-to-zero, and loading before empty [V Stripe]
- Rules in file 01 hold. New specifics: `emptyMessage` renders only when items is `[]` AND not loading; order is loading -> error -> empty -> content; filtered-empty message is a plain string "No customers match your filters." + a "Clear filters" link in the filter bar [V].
- Map: override `frappe.views.ListView` empty render via `listview_settings` + CSS, or inject on `after_render` when `listview.data.length === 0`; detect `listview.filters.length > 0` to switch message. Exact hook VERIFY on v16.

### B5. Selection-driven bulk bar [V Asana, T monday]
- Asana: click, Shift+Up/Down extends, Cmd/Ctrl+click toggles; selected tasks can be bulk assigned, due-dated, tagged, completed, merged, deleted, collaborators added [V]. monday Vibe: batch toolbar is built from Button primitives; primary batch button disabled when nothing is selected [T].
- Why: the toolbar replaces the page header actions only while a selection exists, and says how many are selected.
- Map: v16 list already swaps to an "Actions" menu on checked rows. Style it as a sticky bar: "N selected | Assign | Send template | Export | ... | clear x". Register verbs with `listview.page.add_actions_menu_item`; keep ≤4 inline, rest in a menu; destructive confirm in a dialog that echoes the count ("Delete 12 members?").

### B6. Side peek as the default "open" for dense lists [V Notion]
- Notion: per view "Open pages in" = side peek / center peek / full page; defaults side peek for Table, Board, List, Timeline; center peek for Gallery, Calendar [V]. Attio: clicking a record opens a drawer that shows the same tabs as the full page, resizable by dragging the divider [V].
- Why: the list stays in view and in scroll position; the drawer is a truncated page, not a different thing, so users learn one structure.
- Map: no native peek (file 06). Build one shared drawer component (`happiol.peek(doctype, name)`) rendered by a list formatter on the title cell (modifier-click opens full form). The drawer body = the same four blocks as the form's top: header card, key fields, last 5 activities, primary action. Mount via frappe-ui Dialog-style side sheet in a Desk Page island, or plain DOM drawer in `app_include_js`. Keep tokens identical.

---

## C. Record form

### C1. Tab set is shared between the full page and the drawer; tabs are configurable per object [V Attio]
- Attio record: Activity, Emails, Tasks, Calls, Files, Notes; same tabs in drawer and full page; admins choose tabs per object; relationship tabs are real tables you can filter, sort, aggregate, and edit inline; admins set defaults for everyone [V].
- Map: Member 360 tabs = Overview | Activity | Transactions | Redemptions | Messages | Files. Form Tab Break for 2-4 areas only; relationship tabs use child tables or a Connections-style linked-list HTML. Keep tab names identical in the peek drawer (B6).

### C2. Property layout: pinned header props + grouped body + right rail [V Notion layout builder]
- Notion: up to 4 properties pinned horizontally under the title; property groups stacked vertically; a side panel (Cmd/Ctrl+Shift+\) on the right; "Customize page" sets each property to always show / hide when empty / always hide [V].
- Why: the 4 facts users scan most (tier, balance, last visit, status) never scroll away; empty fields do not take space.
- Map: HTML-field hero card (file 06) renders the 4 pinned facts. Use `depends_on`/Collapsible sections to hide empty groups. Notion's "hide when empty" has no native Frappe analogue: use `depends_on: eval:doc.field` on optional fields. Right rail = Frappe's form sidebar (assign, share, tags) + connections; do not fight it.

### C3. Activity timeline: merge notes, events and tasks in one feed; filter by event type; remember the filter per object [V Attio]
- Attio timeline includes record creation, attribute updates, list changes, notes, emails, past and upcoming meetings, and (since the redesign) all task events (overdue, upcoming, completed); filter by event type, selection remembered per object [V]. Stripe: filled dot = done, hollow = upcoming (file 01).
- Why: past context and next actions in one place; the filter lets a manager hide system noise.
- Map: Frappe's timeline is fixed in position but it already merges comments, versions and communications. Add: a filter pill row above it (All | Comments | Changes | Messages), implemented as CSS class toggles on `.timeline-item` by `data-` type (VERIFY markup on v16), persisted to `localStorage` per doctype. "Upcoming" items (scheduled campaign sends, ToDos) go in an HTML block above the timeline with hollow-dot style.

### C4. Create/edit in a focused overlay, then return to the exact list state [V Stripe FocusView]
- Backdrop blocks the page behind; used for forms that need full attention, wider preview, or "keep their place on the page".
- Map: Quick Entry (dialog) for ≤8 fields; full form only for the rest. Set `frappe.ui.form.make_quick_entry` for Member, Reward, Branch; return to list preserves filters (Frappe does by `frappe.route_options`/list settings, verify).

### C5. Save feedback lives on the button [V Stripe]
- Button has a built-in pending state (visual + disabled) to prevent double submit; no separate spinner.
- Map: Frappe primary button already shows "Saving..."; for custom buttons call `$btn.prop("disabled", true).addClass("btn-loading")`-style helper once in the shared library; never a free-floating spinner.

---

## D. Settings pages

### D1. Settings is a separate view reached from the page header, not mixed into the working page [V Stripe SettingsView]
- Map: our Settings doctypes (Single) sit under one "Settings" sidebar section, with one workspace per product area. Cross-link from each working page's menu ("Points settings"). Never put a config toggle in a list's header.

### D2. One page, grouped sections, each with its own save scope [OURS, consistent with Stripe module header rule in 01]
- Stripe: section actions live in that module's header (`extraActions`), not the page header [V].
- Map: Single DocType with Tab Breaks as groups (Points, Tiers, Messaging, Integrations); Section Breaks titled in plain nouns with one-line Description under each. Dangerous toggles (reset, disable) in a red-bordered final section. Frappe saves the whole Single at once; label the primary action "Save settings" and show the unsaved indicator, no per-section save promise.
- Settings pages double as onboarding: sidebar checklist items deep-link here (01).

### D3. Preferences stored per viewer vs per workspace [V Notion, V Attio]
- Notion tab display and unsaved filters are personal; "Save for everyone" is a deliberate step. Attio admins set the default and users tweak their own.
- Map: user-level in User Settings/localStorage; org-level in Single doctypes. Label which is which in the UI ("Only you" vs "Everyone").

---

## E. Empty and loading states

### E1. Three empty variants, each with copy rules (already in 01) plus the dashboard version [V Stripe, T 925studios]
- First-use empty on a dashboard card: show the zero and flat sparkline with a prompt ("Make your first test payment") rather than hiding the card [T]. Keeps layout stable and teaches what will fill it.
- Map: Number Cards stay at 0; Custom HTML Block shows the dashed-border section-empty box (01). Onboarding Block in workspace for whole-product empty.

### E2. Loading: scope the indicator; delay to avoid flash; never replace navigation [V Stripe]
- Full-view = large centred spinner; section = medium spinner while the rest is visible; in-cell/inline = small. `delay` 200-300ms for most fetches, 0 for known-slow, 100ms for view transitions. Load sections independently so ready content appears first. Button uses its own pending state.
- Map: each Custom HTML Block fetches its own method and renders its own skeleton/spinner (fixed-height container, so no jump); do not block the page on one slow chart. Add a 250ms delay before showing the spinner in the shared JS helper. Use a skeleton (grey block at final height) rather than a spinner for KPI rows: fixed height removes layout shift (standing check #1).

### E3. Error is a separate state with retry [V Stripe]
- Order: loading, error (with retry), empty, content. Map: the shared HTML-block helper renders "Couldn't load X. Retry" in the same dashed box, red-neutral text, one button.

---

## F. Density, spacing, type

### F1. Linear: hierarchy through contrast and dimming, not borders [V Linear]
- 2026-03-12 refresh: consistent headers, navigation and view controls across issues, projects, reviews, documents; redrawn and resized icons; sidebars slightly dimmer so main content stands out [V]. Earlier redesign: Inter Display for headings, Inter for everything else; theme = base colour + accent + contrast value in LCH (3 inputs replaced 98 variables); neutral text/icons darkened in light mode, lightened in dark mode to improve content contrast; accent influence capped for a neutral look [V].
- Map: Frappe v16 sidebar is already a separate chrome; make it one step lower contrast than the main surface (`--surface-gray-2` vs `--surface-base`, [V frappe-ui tokens exist]). One heading face only (the desk font), no second display font. Derive any new colour from existing token steps, never a raw hex.

### F2. One header pattern across all page types [V Linear, V Stripe]
- Linear's 2026 point is consistency of headers and view controls across all page kinds; Stripe's is the fixed archetypes in file 01.
- Map: standing check #3 target: `[title] [primary action] ... [view controls]` in the same y-position on list, report, workspace, settings. Implement once in `happiol.css` on `.page-head`.

### F3. Spacing and type targets (working defaults, mixes [V] and [T])
- frappe-ui: spacing is Tailwind-style `n x 0.25rem` with half steps; colour tokens `--ink-gray-1..9`, `--surface-base`, `--surface-gray-2/3`, `--outline-gray-1/4`, `--elevation-*`, dark via `[data-theme="dark"]` [V preset.js/plugin.js]. Radius is a numbered scale 0-9 plus none/full as `--radius-{n}` (px values not published in the files fetched; read `tokens/radius.js` on the bench) [V]. Prose sizes in plugin: sm 14px/1.5, v3 15px/1.7, letter-spacing 0.02em [V]. Text utility pattern `text-<size>-<weight>` / `text-p-<size>`.
- Stripe card from file 01 (card padding 20, radius 8, KPI value 28/600, card title 14/600, subtitle 13) [T], ≤6 type sizes [T].
- [OURS] scale for Happiol: page gutter 24px (desktop), card padding 16-20px, gap between cards 16px, section gap 24px, row height 32-36px in lists (compact toggle 28px), 6 sizes: 12 caption / 13 secondary / 14 body / 16 section title / 20 page title / 28 KPI. Use `--text-*` aliases in `happiol.css` mapped to frappe-ui tokens when present; do not hardcode in blocks.

### F4. Colour = status only; brand colour on primary action and focus [V Stripe custom-styling rule]
- Stripe limits custom colour per element for contrast/accessibility; only free colour is the app indicator bar (brand colour + icon at the top of an app). 
- Map: our one brand expression is the Happiol app icon/colour in the dock and a 3px header accent on pages; all other chrome neutral. Status pills use `get_indicator` colours (green/orange/red/blue/gray) only.

---

## G. Anti-patterns seen across the set (reject in reviews)
1. Spinner replacing the tab bar or page header (E2).
2. "Create your first X" when rows are merely filtered out (B4).
3. Per-page header layouts (F2).
4. More than 3 promoted filters, filters labelled differently from columns (B2, file 01).
5. Hidden-when-empty dashboard cards: layout jumps, no teaching (E1).
6. Charts without the supporting number, deltas without a comparison period (A2).
7. Peek drawer showing a different structure than the full page (B6, C1).
8. Settings controls placed on working pages (D1).

## H. Build-path summary (maps to the skill's decision tree)
| Pattern | Native | Theme (`happiol.css`) | Shared JS/Block | Island/Page |
|---|---|---|---|---|
| Home KPI row, charts | Number Card, Chart | module frame, heights | sparkline/delta block | no |
| Secondary modules | Quick List, Shortcut | frame | health/onboarding HTML block | no |
| List filters, bulk | quick filters, actions menu | bulk bar style | `happiol_list.js` empty/bulk helpers | no |
| Peek drawer | none | drawer style | `happiol.peek` | optional frappe-ui sheet |
| Member 360 | tabs, sections, Connections | hero card style | HTML-field hero, timeline filter | Page if outgrown |
| Settings | Single + tabs | section/danger style | none | no |
| Loading/empty/error | list empty | dashed box style | shared state helper | no |

## Open VERIFY items for the bench (not claimed here)
- Dashboard chart/number card dynamic date filter on v16 (A3).
- List empty-state hook and `listview.filters` access (B4).
- Timeline item markup for type filter (C3).
- `tokens/radius.js`, `typography.js`, `effects.js` actual values in the installed frappe-ui (F3).
