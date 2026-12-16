# Copy rules: labels, help text, empty states, errors

Audience: store owners, managers, cashiers. Plain business words. Every string through `__()` (extracted by
`tools/i18n_extract.py`); never build sentences by concatenating translated fragments; whole-sentence templates
with `{0}` placeholders.

## Labels
- Sentence case ("Points per visit", not "Points Per Visit"). Nouns for fields, verbs for buttons.
- The word the owner uses: Member, Visit, Bill, Points, Reward, Tier, Store, Message. Never DocType names
  ("Loyalty Ledger Entry" -> "Points history"), never codes or IDs.
- Units in the label or suffix: "Expiry (days)", "Minimum bill (₹)" via currency formatting, not hardcoded symbol.
- Booleans phrased as the "on" state: "Send birthday message", not "Disable birthday message".
- Max ~4 words; the full idea goes into help text.
- Same concept, same word on every screen (one glossary: if it is "Reward" in the list, it is not "Offer" in
  the form).

## Help text (DocField `description`)
- Say the consequence or give an example; never repeat the label.
  - Bad: "Enter points per visit." Good: "Each visit earns this many points, on top of bill-based points."
- One sentence, <= 120 characters. Link to docs only when a concept needs more than one sentence.
- For risky settings: state who is affected and when ("Applies to bills from today. Past bills keep their points.").
- No help on obvious fields (Name, Email). Missing help on a non-obvious field = axis 5 cannot be 3.

## Empty states
Structure: **what this is** + **why it is empty** + **one action** (+ optional secondary link).
- List: "No rewards yet. Rewards are what members spend points on." [Create reward]
- Filtered: "No members match these filters." [Clear filters]
- Workspace block with no attention items: render nothing, unless reassurance matters ("All bills synced").
- Report: "Pick a date range to see points issued and redeemed." (with a default range, this rarely shows).
- Before go-live: point to the setup step that unlocks the data ("Members appear after the first visit is recorded at the counter.").
Never: "No data", "Nothing here", "N/A", a blank table, an illustration with no action.

## Errors
- What happened + what to do, in the user's words: "Couldn't send the message: WhatsApp isn't connected yet.
  Connect it in Settings > Messages." Never a stack trace, error code alone, or "Something went wrong" alone.
- Validation next to the field, naming the fix: "Enter a mobile number with country code, e.g. +91 98765 43210".
- Keep the rest of the page usable; retry action where a call failed.

## Buttons and actions
- Verb + object: "Add member", "Issue reward", "Send test message". Not "Submit", "OK", "Go" (except dialogs
  where the title names the object).
- Destructive: name it ("Void bill"), confirm with consequence ("Points earned on this bill are taken back.").
- Primary button label never changes meaning between states.

## Numbers, dates, status
- Numbers via `la.orgFormat.number`, money via `la_money.js`/currency formatting, dates via `la.orgFormat.date`
  (System Settings formats). Relative time for recency ("2 days ago") with exact date on hover.
- KPIs: value + period + comparison ("1,204 active members · last 30 days · +4%").
- Status words: Active / Paused / Draft / Live / Rehearsal / Needs attention / Failed - one vocabulary, mapped
  from enums in one place.
