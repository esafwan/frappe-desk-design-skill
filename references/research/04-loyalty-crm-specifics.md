# 04 Loyalty / CRM specifics: Smile.io, Yotpo, Square Loyalty, Klaviyo, HubSpot, WhatsApp builders

Sources: smile.io + help.smile.io, loyalty comparison sites (marked vendor-biased), Square Support loyalty articles, Klaviyo help (multi-branch splits, campaign wizard, omnichannel), HubSpot knowledge base (customize-records), WATI and AiSensy docs. Qualitative; no pixel specs.

## Onboarding (Smile, Square)
- Smile: business name, what you sell, a few defaults; lands on a dashboard with Points, VIP, Referrals **already configured with defaults**. Live in under an hour (reviews say ~10 min). Warning from agencies: most merchants click through defaults and never revisit, so defaults must be good and a "next best step" nudge must persist.
- Square: **Get Started** wizard under Customers > Loyalty: points terminology, program type + accrual rule ("1 point per $1"), rewards (up to 15), expiry, participating locations, then a Review step. After launch, Settings holds the same fields.
- Yotpo is the cautionary contrast: config spread across sections, "hundreds of settings", 2h+ setup. Smile wins by putting **earn rules and rewards on one Points page** with a live preview of the member-facing widget beside the rules.
- Pattern: wizard to first value, then the same data editable from a flat settings page. Do not make two sources of truth.

## Rule builder ("Ways to earn / Ways to redeem")
- Each way is a card/row: name, value ("5 points per $1"), on/off toggle, edit. Merchant can rename every rule and point currency. Presets (purchase, account creation, birthday, referral, social follow, review) are one-click add; custom is the last option.
- Admin screens: Points (earn + redeem), VIP tiers, Referrals, Branding/widget, Analytics, Customers. Analytics = members added, points earned/redeemed, redemption rate, top rewards.

## Member (customer) profile 360
- Square: loyalty is a panel inside the customer profile, with activity feed (enrolment, earned, redeemed), "Manage" for coupons/rewards, adjust points, merge profiles, update phone, unlink cards. Identity is phone-number based; different number = new profile (explain this in UI).
- Smile: customer page has a points card with **Adjust balance** (reason kept for audit + optional customer-visible note), plus referral activity, VIP tier, points expiry.
- HubSpot record page (public layout limits useful as a template):
  - Left sidebar (about, key properties, subscriptions), middle (Overview tab = highlights + recent activity; Activities tab = chronological timeline, upcoming on top; max 5 tabs), right sidebar (associated company/deals/tickets).
  - Limits: 50 cards total; 24 properties per middle-column list, 50 per sidebar. Collapsible sections in the middle column. Rarely needed info behind hover; cards collapse. Team-specific layouts. Users can reorder sidebar cards.
  - Tip: put outside context (orders, tickets) in the middle column where work happens.
- For a loyalty member: header (name, phone, tier badge, points balance, status, consent), quick actions (Adjust points, Issue reward, Send WhatsApp), left properties, middle timeline of ledger/visits/messages, right related (cards, referrals, rewards).

## Campaign builder (Klaviyo)
- Linear **wizard** for single-channel: Setup (name, type, date) > Recipients (up to 25 lists/segments; can create a segment from a typed description inline) > Content (A/B variation) > Schedule/send. Review step with checks before send.
- **Calendar** is an entry point: click an empty date to create. Library of pre-built drafts. Omnichannel campaigns switch to a **canvas** with "Add path" (max 10), each path its own audience, messages ordered by send date left to right.
- Flows (automations): trigger > actions. Multi-branch **Split** (from Logic section in sidebar): up to 20 paths (19 + "Everyone else"), evaluated in order, first match wins, unconfigured path shows "Add path criteria" and is skipped; everyone continues (splits don't drop people). Same filter builder reused everywhere.

## WhatsApp flow builders (WATI, AiSensy)
- Canvas with a **Flow Start** node (keyword triggers), message nodes, question nodes (store answer as attribute), condition true/false, API request node, template node, handoff to human/AI agent. 60+ starter templates; or generate a draft from a prompt then edit.
- Template node = dropdown of **approved templates only**, so unapproved ones cannot enter a flow. Rejected templates are visible with resubmit. AI-drafted templates still need Meta approval ("generated is not approved"). Show template status chip: Draft / Pending / Approved / Rejected (+reason).
- Meta rules to surface in UI: utility templates cannot be promotional; marketing templates only to opted-in contacts (tie to consent); click tracking disables use in chatbot flows (AiSensy); caps on templates per flow.

## Rules to steal
- Ship good defaults on day one; setup wizard ends in a live program, then everything editable on one flat Settings page.
- Earn/redeem rules: one page, one card per rule with toggle and a plain-English value sentence ("1 point per Rs.1"); live preview of what members see.
- Member 360: identity header + balance + tier + quick actions on top; timeline middle; related records on the side; always an auditable Adjust points with mandatory reason.
- Show identity rules (phone is the key) where staff merge or edit members.
- Campaign wizard: Setup > Audience > Content > Schedule > Review; audience supports segments with live count; calendar as alternate entry.
- Journey canvas: first-match-wins branching with "Everyone else"; empty branch visibly flagged; reuse the same filter builder as segments.
- WhatsApp: only approved templates selectable; status chip with reason on rejection; consent gate on marketing sends.
- Analytics on top of the rule page: redemption rate, points issued vs redeemed, top rewards.
