# 01 Stripe dashboard, settings, tables: design language

Provenance: Stripe's Dashboard design system is internal. Numbers below come from public Stripe Apps docs (docs.stripe.com/stripe-apps/design, /patterns/*) and third-party breakdowns (blakecrosley.com/guides/design/stripe, 925studios). Third-party numbers are approximations of the look, not Stripe tokens. Treat as targets, verify visually.

## Structure
- Three page archetypes only: **OverviewPage** (metrics, charts, modules), **ListPage** (search, filter, sort, paginate, row opens detail), **DetailPage** (breadcrumb back to list, primary action first in header). Settings is a fourth, separate **SettingsView** reached from the page header, never mixed into the working page.
- Create/edit happens in a **FocusView** (overlay drawer/dialog with backdrop) so the user keeps their place on the list. Multi-step tasks: stepper + actions in the **footer**, final action is the single primary button.
- Page header = title + ONE page-level primary action (`pageAction`) + settings link. Detail header: actions for the selected record, primary first. Section-specific actions live in that section's module header (`extraActions`), not the page header. Drawers allow max 3 header buttons.
- Navigation is job-based (Payments, Payouts, Customers, Disputes, Billing, Reporting), not data-model-based. Global search spans object types. An onboarding checklist lives in the sidebar until complete (not a modal); each item deep-links to the settings page that does it.
- Home is opinionated: ~5 fixed metrics (gross volume, net volume, new customers, successful payments, date compare). No "add widget" customisation. Previous-period comparison shown beneath the primary figure.

## Tokens (approximate, third-party)
- Page bg #F7F8FA, surface #FFF, text #1A1F36, secondary text #697386, brand #635BFF (hover #5851DB), hairline #E3E8ED (cards: 1px at ~5% black).
- Status: green #30D158 / amber #FFB800 / red #FF3B30 meaning succeeded / pending / action needed. Colour is reserved for status; trends are monochrome sparklines.
- Card: padding 20px, radius 8px, header bottom margin 16px, shadow `0 2px 4px rgba(0,0,0,.05)`. Card title 14px/600; subtitle 13px, 4px above; KPI value 28px/600. Button: padding 10px 16px, radius 6px, weight 600, hover 150ms ease. Animation 200-400ms; loading pulse 1.5s opacity .6-1. Six type sizes total.
- Section header: title left, "View all" link right. Fee/summary: label left, amount right, divider, bold total. Timeline: filled dot = done, hollow = upcoming. Test/Live mode badge in header.

## Tables and filters
- Tables are the primary surface: numbers right-aligned, text left, sticky header/first column, row click opens detail, export in header.
- Filters mirror questions users ask (date, customer, status, amount), labelled exactly like the column headers. NO filter by internal id. Max 2-3 promoted filters; rest behind "More filters".
- **Filter chips**: two states. Suggested = label + "+" opens a menu; Active = "Label: value" + x clears. Show "Clear filters" link at row end only when something is active. Date range and multi-select use dedicated pickers, not a chip menu.
- Filter in the data layer before the table so pagination and counts stay right.

## States (copy rules are quotable)
- Order of render: loading, then error (with retry), then empty, then content.
- Empty title = what's missing, short phrase with full stop ("No customers yet."). Description under 14 words, active voice ("Payments appear here after your first sale."). Action text echoes the title ("Add customer", never "Get started").
- Filtered-to-zero is a different state: "No customers match your filters." + Clear filters. NEVER show "create your first" when rows are merely hidden.
- Section-level empty (one card on a page): compact box, dashed 1px neutral border, medium radius, large padding, title in body (not bold), caption secondary centered.
- **Toast** = temporary, triggered by the user's action, bottom of screen, max ~30 characters, optional action. **Banner** = persistent, system-level, needs action, sits under header / above the related content, title + body.
- Custom styling is intentionally limited so contrast stays accessible; the only free colour is the app brand bar.

## Rules to steal
- Fixed page archetypes (Overview / List / Detail / Settings); every desk page must map to one.
- One primary action per page header; secondary actions in module headers; destructive ones in a menu.
- Create/edit in an overlay that preserves list position and filters.
- Chips with plus/x states for filters; "Clear filters" only when active; labels = column names; no ID filters.
- Colour = status only; trends monochrome; brand colour only on primary action/focus.
- Empty state formula: "No X yet." + one sentence on when data appears + action named after X; filtered-empty gets Clear filters instead.
- Toast under 30 chars for confirmations; banner for persistent system issues.
- Hairline 1px borders, 8px card radius, 20px card padding, 14/13/28 type for card title/subtitle/KPI, at most 6 type sizes.
- Onboarding checklist persistent in the sidebar, each item links to the real settings page.
- Opinionated home: fixed KPIs, comparison to previous period, no widget picker.
