# Benchmark notes

What to borrow (the principle, never the brand, logo, illustration or exact look) and where it applies in
Happiol. When a critique says "worse than X", cite the pattern below. Sourced detail (provenance, VERIFY marks):
`references/research/01..06`.

## Stripe (Dashboard)
- **Object page anatomy**: header with the object's identity + status pill + 1-2 primary actions; a compact
  key-facts row; then sections (Activity, Details, Metadata) where Details is a two-column label/value list,
  not inputs. -> Loyalty Member, Reward Redemption, Bill/Visit forms: summary strip + read-only details, edit
  in place or in a dialog.
- **List with filter chips**: "+ Status", "+ Date" chips that become filters; saved views as tabs above the list.
  -> List view standard filters <= 3 plus saved views.
- **Every number has a period and comparison**; hover shows exact values. -> KPI rule (AP-21).
- **Test/live mode banner**, consistent everywhere. -> Rehearsal/Live banner (`la.page.bannerHtml`).
- **Empty states teach**: one sentence on what the object is, a primary create action, a docs link.

## Linear
- **Speed as design**: instant navigation, optimistic updates, skeletons; keyboard-first (Cmd-K, shortcuts in
  tooltips). -> Performance axis; ensure Frappe awesomebar routes to Happiol pages by business words.
- **Restraint**: one accent colour, thin borders, no shadows, dense but rhythmic lists (one-line rows,
  muted secondary text, icon + title + meta). -> list row design, consistency axis.
- **Properties side panel**: status, owner, dates in a narrow right rail; content in the main column.
  -> forms with a long body (journey, campaign): main = the job, rail = properties.

## Notion
- **Progressive disclosure**: blocks show controls on hover; advanced options in "..." menus; empty pages
  suggest templates. -> collapsible good-to-have sections, templates as empty-state action.
- **Calm typography**: generous line height, few sizes, content-first. -> type ladder discipline.
- **Database views**: the same data as table/board/calendar with per-view filters. -> saved views, not
  duplicate pages.

## Asana
- **My work first**: home is "what needs me" (tasks due, inbox), not a menu. -> workspace "Needs attention"
  before links.
- **Inline creation**: add a task in the list row without leaving. -> quick entry for simple DocTypes.
- **Clear status language**: On track / At risk / Off track with colour + word. -> indicators.

## Monday
- **Status columns** as coloured labels with text; group by status with counts. -> list group-by, pills.
- **Dashboard widgets** each answer one question with a title that is the question. -> KPI/chart titles as
  questions or outcomes.
- **Automation recipes in plain sentences** ("When status changes to Done, notify owner"). -> rule builder,
  journey builder, audience builder (`la_audience/sentence.js`): sentence-first summaries.

## Attio / modern CRM
- **Record page = timeline + attributes**; attributes editable inline, empty attributes collapsed under
  "Show N empty". -> Member 360: hide empty fields instead of showing blanks.
- **Lists as saved queries** with column pickers. -> report view for power users only.

## Patterns to beat them on (Happiol's own edge)
- Real dark mode with equal quality; locale-aware numbers/dates (`la.orgFormat`); business-owner language
  (store, visit, points, reward) instead of SaaS jargon; WhatsApp-native previews in messaging screens;
  role-filtered homes (owner vs cashier vs manager).
