# Desk sidebar and rail (dock) customisation

For: changing the left rail (`.dock`), the sidebar, its rows, or its active state in the Happiol desk (Frappe v16).
Follow in order. STOP = ask the coordinator.

Sources (verified 2026-12-18):
- Plan: workspace `docs/ui-program/specs/desk-rail.md` (note: it names the patch `happiol.patches.v1.dock_floating_default`; WRONG, the real path is `happiol/patches/v0_x/dock_floating_default.py`, see below).
- Code: commits `612ee108f` (feature), `47a3a5097` (test scripts), merged into `ui/program` as `36537f7c7`; worktree `worktrees/happiol-ui`.
- Frappe: `~/frappe/masters/v16/apps/frappe/frappe/public/js/frappe/ui/sidebar/{dock.js,sidebar.js}`, `public/scss/desk/dock.scss`.

---

## 1. Frappe dock modes
- Field `User.dock_mode`, options `Floating` / `Pinned`, stock default `Pinned`.
- **Pinned**: 56px rail (+1px border = 57px) always visible; it owns search, bell, Flow and the user avatar, and the sidebar copies are hidden.
- **Floating**: the dock is `position:fixed`, parked off screen; revealed by pointer at the left edge (x <= 1px) or `shift+ctrl+/`. The sidebar keeps search, bell and user menu.
- Phone (<= sm, 390): the dock is hidden anyway; sidebar is a drawer. Nothing to change there.

### Why Happiol defaults to Floating
- Every rail item duplicates something in the sidebar (logo/app switcher, search, bell, Flow, avatar).
- Content reclaims 57px: main-section x 281 -> 224; at 1024 content width 743 -> 800.
- Native Frappe setting: zero JS, survives upgrades; a user can choose Pinned again in User Settings.

DON'T: hide `.dock` with CSS, re-parent or clone dock nodes, or patch `dock.js`. If a per-page override is ever needed, call `frappe.app.sidebar.dock.set_pinned(false)`; STOP and ask first.

---

## 2. How the default is set (two pieces, both required)
1. Property Setter fixture, new users: `happiol/fixtures/property_setter.json`, name `User-dock_mode-default`, `doc_type: User`, `field_name: dock_mode`, `property: default`, `value: Floating`. Exported by `hooks.py`:
   ```python
   fixtures = [{"dt": "Property Setter", "filters": [["name", "in", ["User-dock_mode-default"]]]}]
   ```
   If you add another Property Setter, add its name to that `in` list (else it is not exported/imported).
2. One-time idempotent patch, existing users: `happiol/patches/v0_x/dock_floating_default.py`, listed in `happiol/patches.txt` as `happiol.patches.v0_x.dock_floating_default`:
   ```python
   names = frappe.get_all("User", filters={"user_type": "System User", "dock_mode": ["in", ["", "Pinned", None]]}, pluck="name")
   for name in names:
       frappe.db.set_value("User", name, "dock_mode", "Floating", update_modified=False)
   if names:
       frappe.clear_cache()
   ```
   Frappe runs a patch once per site, so a user who later picks Pinned keeps it. Safe to run twice.

---

## 3. First-paint reserve (no layout shift)
Frappe mounts the sidebar about 0.9s after first paint. Until `body.dock-active` exists, Happiol reserves the sidebar width so the page does not jump.
- Reserve **sidebar width only** (`var(--sidebar-width)`, 224px). The old reserve `sidebar + dock + 1px` left a dead 57px strip with Floating.
- Two places (both changed in `612ee108f`):
  1. `PATCHES` string in `happiol/frontend/scripts/gen-tokens.mjs` -> generates into `happiol/public/css/la_foundation.css`:
     ```css
     @media (min-width: 768px) {
       body:not(.dock-active):not(:has(.body-sidebar .sidebar-item-container)) .main-section { margin-inline-start:var(--sidebar-width); }
     }
     ```
  2. `happiol/public/css/la_layout.css` (hand-written, fine to edit):
     ```css
     @media (min-width: 1024px) {
       body.desktop-page:not(.dock-active) .main-section { margin-inline-start: var(--sidebar-width); }
     }
     ```
- Edit step 1 in `gen-tokens.mjs`, then `cd happiol/frontend && node scripts/gen-tokens.mjs`. Never edit `la_foundation.css` by hand.
- Accepted: a user with a collapsed sidebar or a Pinned dock may shift once.

---

## 4. Hiding Flow (the AI assistant entry)
One rule in the generated "Frappe literal patches" block (source: `gen-tokens.mjs` `PATCHES`):
```css
.body-sidebar .sidebar-flow, .dock .dock-utilities > .dock-item:not(.navbar-modal-search-mobile):not(.sidebar-notification) { display:none; }
```
- `.body-sidebar .sidebar-flow` covers the expanded (224px) AND collapsed (48px) sidebar.
- The dock selector covers the Flow button in a Pinned dock (dock.js renders it as a classless third utility button).
- `ctrl+i` is left to Frappe (Flow still opens by keyboard).

## 5. Where things live after the change
| Item | Expanded sidebar | Collapsed (48px) |
|---|---|---|
| Search | `.standard-items-band > .navbar-modal-search-mobile` | icon in rail |
| Notifications | `.standard-items-band > .sidebar-notification` | bell icon |
| User menu | `.body-sidebar-bottom .dropdown-navbar-user .sidebar-user-button` | avatar |
| App switcher | sidebar header dropdown; dock tray (edge hover / shift+ctrl+/) | same |

Shortcuts that must keep working: `ctrl+k` (awesomebar), `ctrl+g` (global search), `ctrl+/` (collapse sidebar), `shift+ctrl+/` (open dock tray), `ctrl+i` (Flow).

Known stock Esc behaviour: `dock.js` closes the open tray on a document `keydown` Escape and on click-away. The test script `tools/ui-program/rail_dock_api.cjs --escdebug` presses Esc twice (second time after `blur()`), because focus inside the tray can need that. Treat it as stock; do NOT patch. (Exact first-press behaviour: UNVERIFIED, run `--escdebug` if it matters.)

---

## 6. Sidebar content (JSON)
- File: `happiol/happiol/sidebar/happiol/happiol.json` (27 items at 2026-12-18; rows like `{"label":"Home","link_type":"Page","link_to":"happiol-overview","icon":"house","type":"Link"}`).
- Frappe re-imports it on migrate ONLY if its `modified` stamp is newer than the DB copy. After any edit, bump `modified` (e.g. `"2026-12-18 10:00:00.000000"`). Forgot it = your change silently does not appear.
- `tools/ui-program/slot.sh` decides whether to migrate with a regex (line ~110) that has `/workspace/`, `/doctype/`, `fixtures`, `patches` but NOT `/sidebar/`. A sidebar-only change will not trigger migrate on a slot: run `bench --site <site> migrate` yourself.
- For bigger sidebar/dock edits use the `frappe-desk` skill (`fdesk`).

### Active-row hook
- File: `happiol/public/js/la_ui/hooks/island_head.js`. `installWhenReady(win, tries=40, delay=250)` retries until the desk router exists (it is installed from `la_ui.bundle.js` on every desk page).
- Finding the row: `sidebarSlugsFor` tries, strongest first, the page's configured `sidebar_route` (from `ui/island_pages/<page>.json`), then the page name, then the doctype of a List/Form route.
- If a row does not light up: add `"sidebar_route": "<row slug>"` to that page's island JSON. Do not write another active-row script.

### IA rules
- DO: daily-use screens in the sidebar; one-time setup grouped under one Setup/Settings section.
- DON'T: put raw doctype lists, ledgers or log tables in the sidebar (reach them from a screen).
- Look of rows: see `desk-theme-css.md` (neutral grey active row, no left bar).

---

## 7. Verification checklist
Scripts: `tools/ui-program/rail_capture.cjs` (before/after, collapsed, edge hover, CLS), `rail_dock_api.cjs` (`--page`, `--esc`), `rail_checks.sh` (on a supertester slot).
- [ ] `bench --site happiol-test.localhost migrate`; Administrator and a Manager user: `frappe.boot.desk_settings.dock_mode === "Floating"`.
- [ ] Body has `dock-active`, not `dock-pinned`; `.dock` rect x < 0.
- [ ] `.main-section` x = 224 expanded (1440 and 1024), 48 collapsed (ctrl+/); no horizontal scroll.
- [ ] Hard reload `/desk/happiol`: CLS < 0.1 (spec target 0.05).
- [ ] Flow absent: `document.querySelectorAll('.body-sidebar .sidebar-flow')` all `display:none`, expanded and collapsed.
- [ ] Bell and user menu reachable in collapsed sidebar; ctrl+k opens search.
- [ ] Edge hover / shift+ctrl+/ open the tray; Esc / click-away close it.
- [ ] 390 unchanged vs before.
- [ ] Run the patch twice: second run changes nothing; a user set to Pinned stays Pinned after migrate.
- [ ] Shots light + dark at 1440, 1024, 390 into `artifacts/screens/dev/desk-rail/`.
