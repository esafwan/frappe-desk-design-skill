# 05 Form design best practice

Sources: NN/g (progressive disclosure; accordions on desktop), GOV.UK Service Manual + Design System (structuring forms, designing good questions, error message), Stripe Apps empty-state/progress patterns, monday WorkForms guidance. A few widely-held practices (label above input, single column) are noted as convention rather than a fetched citation.

## Structure
- **Progressive disclosure**: put frequent controls first; rare/advanced behind one extra level. NN/g: more than 2 disclosure levels hurts usability. Distinguish *progressive* (most never need level 2) from *staged* (everyone walks every step).
- **One thing per page** for transactional/guided flows (GOV.UK): one question or decision per step, back link, "Continue" not "Next"; label can be the page heading only when there is a single question.
- **Sections vs tabs vs accordions**
  - Plain scrolling sections with headings: default when users need most of the content or must compare (NN/g: scrolling beats deciding which heading to click).
  - Tabs: a few long, distinct, independent areas (e.g. Details / Rules / Activity). Users focus the default tab and miss others, so keep critical required fields on the first tab; show error/badge counts on tabs with problems.
  - Accordions: independent, optional sections users rarely need together (Advanced). Allow several open; keyboard accessible; avoid for short content or deep hierarchy. Auto-expand a section that has an error.
  - Folded steps with no summary make people reopen them to double check: show a one-line summary of each collapsed section.
- Single column for data entry; pair only short related fields (first/last name, city/pin). Group related fields under a heading, 24-32px between groups, 12-16px between fields (working default).
- Order fields by user's thought order, required first, optional last. Cap about 15 questions on intake forms (a vendor reports 20-30% drop beyond; anecdotal).

## Labels, help, errors
- Labels above inputs, sentence case, never placeholder-as-label. Avoid placeholder text; put examples in hint text.
- **Hint text**: one short sentence under the label, no full stop (GOV.UK), next to the field it explains. Long/rare help goes in an expandable "details" / "Learn more". Say why you ask when it's sensitive (phone, consent).
- Mark the minority: if most fields are required, mark optional ones "(optional)".
- **Errors**: inline, red, after label+hint, in the label's language, instruction form ("Enter a mobile number with country code"), specific per failure type, no "sorry/please", never blame. Plus a summary at top ("There is a problem") linking to each field and moving focus there. Keep everything the user typed. Validate on blur/submit, not per keystroke.
- Defaults and smart inference: prefill what you know (from active filters, from the member record); use select/radio/segmented control over free text; show units and formats ("Rs.", "%", "days").

## Actions
- One primary button per form, verb + object ("Save reward", "Send campaign"), right/bottom aligned and sticky when the form scrolls; secondary = Cancel as text/ghost; destructive separated and confirmed with consequences stated.
- Primary action disabled only if you also explain why (inline list of what's missing); prefer enabled + validate.
- Footer stepper for multi-step; final step's button is the primary. Autosave drafts for long forms; show "Saved just now".
- Overlay (drawer) for create/edit that doesn't need page context; full page for long config; keep list position when closing.

## States
- Empty: "No X yet." + one-line why + action named after X (Stripe). Filtered empty: say filters hide rows + Clear filters. Error state with retry is separate from empty. Loading: skeletons.
- Confirmation: short toast ("Reward saved") plus where to find it; irreversible actions use a confirm dialog naming count/impact.

## Rules to steal
- Default to scrolling sections; tabs only for 2-4 independent areas; accordions only for Advanced/rare.
- Max 2 disclosure levels. Collapsed section shows a summary line and error badge.
- Label above, hint below label, one sentence, no placeholder-labels.
- Errors: inline + summary, instruction wording, focus first error, preserve input.
- One primary action, verb+object, sticky; Cancel quiet; destructive apart + confirmed.
- Prefill from context; prefer selects over text; show units.
- Under ~15 fields on first screen; push the rest into "Advanced".
- Never leave a form screen without a stated next step after save.
