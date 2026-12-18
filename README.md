# happiol-desk-design

Skill: the product-design method for every Happiol (Frappe v16) desk surface. Entry point: `SKILL.md`
(process, rubric, decision tree, architecture summary); details load on demand from `references/`.

- `references/` - process and scoring, surface rules, build-path decision tree, central component architecture
  (investigated against the happiol app), templates (verdict, evidence, review, worker brief, escalation),
  anti-patterns, benchmark notes, copy rules; `desk-theme-css.md` (global desk tokens and the Quiet Ledger theme)
  and `desk-sidebar-rail.md` (Floating dock default, sidebar reserve, Flow, sidebar JSON, active row);
  `desk-form-design.md` (form worksheet and brief, v16 form DOM map, control tokens, build path, checklist, worked examples).
- `scripts/desk_probe.js` - in-page measurement of a live desk screen, including the standing-check hard fails (HF-S5 = largest CLS session window after `window.__la_probe_since`, desk-frame shifts apart as `perf.cls_shell`)
  (scroll/overflow, lack of design, token drift) and a layout fingerprint; `scripts/fingerprint_diff.cjs` compares
  fingerprints of one page type against its baseline; `scripts/probe_selftest.cjs` checks both
  against a fixture (`PLAYWRIGHT=/path/to/node_modules/playwright node scripts/probe_selftest.cjs`).

- `scripts/after_check.sh <evidence-dir> <repo> <first-commit-sha>` - evidence guard (RB-2): refuses identical before/after, before newer than the lane's first commit, identical scrolled twins, dirty trees, missing `fingerprint-diff.txt`.
  Probe HF-E0 (page not rendered) is checked first: set `window.__la_probe_route` before probing.

Installed by symlinking this directory into the agent skill directories (`~/.agents/skills`, `~/.claude/skills`,
`~/.codex/skills`, `~/.gemini/skills`).
