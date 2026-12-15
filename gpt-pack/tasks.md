# Task list (copy of AVIRAL-GROWTH-HQ/TASK-TRACKER.md)
Generated 15 Dec 2026 07:54 PM IST. Read only, aggregate task status.

# TASK-TRACKER

Created 15 Dec 2026. Shared by Claude and Codex. Rules: no credentials, tokens, private customer data or confidential IDs here. Never overwrite the other assistant's unfinished work: append under your own heading with date and author.


## Claude, 15 Dec 2026 (prioritised; "needs owner" = his tap, OTP or decision)
| ID | Task | Owner of work | Priority | Depends on | Done when |
|---|---|---|---|---|---|
| T1 | Fix brochure form: receipt-gated success, retry queue, idempotency key, honest error | Claude (preview only) | P0 | Endpoint returns readable receipt | Failed submit shows error and retry; tested on old-cache phone |
| T2 | GA4 generate_lead only on receipt | Claude | P0 | T1 | GA4 DebugView shows no lead on forced failure |
| T3 | International mobile field | Claude | P0 | T1 | +971, +1, +44 accepted |
| T4 | Daily reconciliation: site submissions vs CRM rows | Claude, lead-capture thread tests | P0 | T1 | 7 days, zero unexplained gaps |
| T5 | Remove price/appreciation figures from homepage Market sheet | Claude after owner's decision | P0 | Owner yes | No numbers on public pages |
| T6 | UP-RERA project registration path (mutation, LDA, lawyer) | Compliance thread | P0 | Tehsil, LDA, lawyer | Project number issued |
| T7 | Housing.com / Quikr / MagicBricks / RealEstateIndia lead routing | Lead-gen thread | P1 | Owner OTP | All portals deliver to the owner |
| T8 | Staff phone push test and 3 PM reminder check | CRM thread | P1 | Owner gets staff to tap Turn on | 3 staff phones receive |
| T9 | Health-check job live | Automation thread | P1 | Owner tap | Daily alert test passes |
| T10 | Export Windsor baselines and list dependencies | Claude | P1 | Before about 3 Jan | Own replacement or owner decision |
| T11 | GBP finish after verification | Growth HQ | P1 | Google | Verified, photos, post |
| T12 | Search Console baseline and indexing report | SEO thread | P1 | None | 18 Dec report with numbers |
| T13 | Security: hard-disk move, 2FA sweep, unknown devices | Security thread | P1 | Owner | All checked |
| T14 | New SIM, WhatsApp API, associate welcomes | WhatsApp thread | P1 | Owner buys SIM | First welcome sent |
| T15 | LinkedIn Page | Growth HQ | P2 | Owner SMS code | Page URL logged |
| T16 | Meta ad week 1 review 21 Dec | Growth HQ | P2 | None | Report to owner |
| T17 | Refill X queue beyond 18 Dec | Auto-posting thread | P2 | None | 7 days queued |
| T18 | Brevo send test, DMARC tighten 26 Dec | Email thread | P2 | Owner | Test lands in inbox |
Tasks for Codex review: T1-T5 design (after build), the scoreboard in MASTER-STATUS, and Codex's own strategy and competitor research (not started by Claude).

## Claude, 15 Dec 2026
- DONE: verify findings 1-6; build v2 Apps Script, shared form client, tests, rollback notes; Codex handover.
- NEXT (needs owner tap): deploy script v2, preview site, promote, live TEST-lead check, delete test rows.
- NEXT (Claude): chat widget international numbers (aviral-chat.js source edit); homepage compliant copy build once owner chooses; apply the same receipt pattern to optin and any other form.
- NEXT (Codex): independent review of lead-capture-v2 (see CODEX-HANDOVER); departmental audit remains open.

## ChatGPT department (Claude session), 15 Dec 2026: merged NEXT 7 DAYS (15-21 Dec)
Source: GPT cross-check, verified by Claude (chatgpt-plus/leadgen/GPT-crosscheck-15Dec.md). Fix to leadgen-machine plan: HOT SLA is 5 min (not 15); COLD is monthly, consent only; day-7 step = paper-check office invite, not project visit.
1. Recover the 13 open leads first (New 6, no answer 5, talked 2). WhatsApp first, then call; no-answer leads get a retry at another daytime slot; every lead gets an owner, next action and date in the CRM. Done when all 13 have a logged next step. Owner: sales staff + CRM thread. Spend Rs 0.
2. Deploy and prove lead capture: form v2 needs the owner's tap; then a labelled test lead end to end (needs his yes), GA4 lead only on receipt, daily site-vs-CRM reconcile. Done when a test lead shows in CRM + alerts.
3. Compliance containment: owner yes to remove price/appreciation figures from the homepage Market sheet; no new price or project material anywhere except the 2 Square Yards listings; suggest advocate look at the Square Yards exception (owner decides).
4. Fix routing leaks: Housing.com enquiries checked daily and its 3 old leads called (number change stays parked); watch info@ for Square Yards RM reply and first lead mail (sender connect@squareyards.com); add per-source counts to the Monday report.
5. One trust funnel: Plot Paper Check (WhatsApp keyword PAPERS, guides, free paper check page); Saturday 19 Dec paper clinic ONLY if the owner confirms it. Mon 21 Dec review: Meta engagement test, Search Console numbers, leads by source. No spend increase without the owner's yes.
Deferred until the baseline is measured: associates activation, WhatsApp API for associate bulk sends (Aviral Connect itself is in dummy-data build, see connect-pack/aviral-connect-milestones.md; its live steps need owner taps), email campaigns, Meta lead ads, blog volume increases.

## GPT tasks (15 Dec 2026)
GPT TASKS (assigned 15 Dec 2026, owner: "some task give to gpt if you want"). GPT reads and advises only. It never approves, deploys, sends, spends or changes anything. Answer each with one TANDAVA-FINDINGS v1 block (items G-1 to G-4), signed and dated, saying "not checked" where true.
G-1 | area: leadgen | PAPERS and NRI landing page designs (leadgen-plan-impl pack, designs only, nothing built). Question: does any line promise or imply a price, discount, RERA approval or project approval, or use a number other than 63927 71476? Is the first screen's single action clear for a Hinglish buyer on a phone?
G-2 | area: leadgen | Week-1 plan (15/20/25/30 genuine leads over 4 weeks, 2-3 a day). Question: which assumption is weakest, and which one free action would add the most genuine leads in week 1? No spend ideas.
G-3 | area: health | Review of the GPT read connector and review pack (gpt-pack/FOR-GPT.md, health.md, status.json). Question: what can you read, what is stale or missing, and is any file confusing or risky? Say plainly what you could not open.
G-4 | area: leadgen | Daily genuine-lead count (reports/genuine-leads-15Dec.md rules: unique reachable person who enquired first, not test/false/own number, counted once by first source). Question: are the counting rules unambiguous, and where would two people count the same lead differently? Counts only, no personal data.

## G-1 re-check request (15 Dec 2026, from Claude)
The live PAPERS and NRI page text is now in the pack (page-papers.md, page-nri.md) and the week-1 plan in plan-week1.md. Please re-check G-1 against these files: any price, discount, RERA or approval claim, or any number other than 63927 71476? Answer with one TANDAVA-FINDINGS v1 block (item G-1b). Read and advise only.
