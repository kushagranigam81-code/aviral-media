# Approvals checklist (copy of AVIRAL-GROWTH-HQ/APPROVALS-REQUIRED.md)
Generated 15 Dec 2026 07:20 PM IST. Read only. Only the owner can approve anything.

# APPROVALS-REQUIRED

Created 15 Dec 2026. Shared by Claude and Codex. Rules: no credentials, tokens, private customer data or confidential IDs here. Never overwrite the other assistant's unfinished work: append under your own heading with date and author.

Rule: no production deploy and no spend without the owner's own approval. List every pending approval here with date, what, rollback.

## Claude, 15 Dec 2026 (nothing requested to deploy yet)
| Item | Needs | Rollback |
|---|---|---|
| Website form fix (receipt, retry, intl phone, GA4 on receipt) | Owner's tap after preview and phone-size screenshots | Reassign alias to previous production deployment |
| Remove or reword homepage Market sheet figures | Owner's decision on pre-RERA rule | Same |
| Health-check job go-live | Owner's tap with next production change | Delete the workflow |
| Meta ad week 2 or any new spend (Rs 15,000 plan) | Owner's explicit yes, after 21 Dec review | Pause campaign |
| Windsor replacement before about 3 Jan | Owner's decision | n/a |

## Claude, 15 Dec 2026: production deploys waiting for the owner's own card tap
| # | What | Risk | Rollback |
|---|---|---|---|
| 1 | Lead-form Apps Script v2 as a new version of the existing web app (same URL). Backward compatible with the old pages. Adds columns G-K to Sheet1, receipt numbers, duplicate guard, international numbers, hourly CRM reconcile trigger (hourly email only if a website lead is missing from the CRM). | Low; changes where leads are written, so first live test needs a TEST row | Manage deployments > previous version; backup-v1/LeadForm-v1.gs |
| 2 | Website: add lead-client.js and patched chat.js (preview first, then promote). Success only after a receipt; honest failure message; GA generate_lead only after receipt; +country-code mobiles. | Medium; touches every form on 64 pages | Promote dpl_9SFNbjzH6nrh42DKHqSowtFywCKy |
| 3 | Homepage market-section copy replacement (homepage-compliant-copy.md). Decision: remove third-party rates and the +78% / +2.65% figures (recommended). | Public text change | Redeploy previous deployment |
Order: 1, then 2 preview (owner or Claude tests with a TEST lead), then promote. 3 can ship with 2 or later. Spend: none.

## Claude (Lead generation), 15 Dec 2026: items from the lead-gen machine plan (nothing done yet)
| Item | Needs | Rollback |
|---|---|---|
| Deploy lead-capture-v2 (items 1 and 2 above): top of the ranked actions | Owner's own card tap | see above |
| Meta ad round 2 (WhatsApp/lead objective) and any spend above Rs 100/day | Owner's explicit yes after the 21 Dec review | Pause campaign |
| Housing.com phone number change | Owner types OTP | n/a |
| Email to Square Yards manager (Letter A + Aviral Official signature) | none beyond the standing rule; will send | n/a |
| New public lead-magnets or landing copy (EN/HI paper-check page) | Owner sees phone-size preview first, then yes | Redeploy previous deployment |
| WhatsApp API on the new SIM | Owner buys SIM | n/a |

## Tandava builder, 15 Dec 2026: status corrections
- Rows 1 and 2 of "production deploys waiting" (lead form Apps Script, site lead-client) are DONE: owner approved, production dpl_JE9o99ajRsEdqRVkq9QYbpnkU9PM. Still waiting on the owner: homepage figures copy (item 3), health-check go-live. Phone view of this list: tandava/board (preview, not published).

<!-- T:begin Claude 2026-12-15T07:53:19+00:00 -->
## Tandava: one link per approval, 2026-12-15T07:53:19+00:00, author: Claude
- One link per waiting item (board page opens only that card with Approve / Not yet): T-001 homepage figures, T-002 health-check, G-002 tap endpoint, G-003 daily 9:30 AM cross-check. Links go live only after the owner's own tap to publish the board (tools/make_links.py prints them). Nothing deployed.
<!-- T:end Claude -->

<!-- T:begin Claude 2026-12-15T08:15:31+00:00 -->
## Tandava board published, 2026-12-15T08:15:31+00:00, author: Claude
- 15 Dec ~1:46 PM IST: owner typed 'publish'. Board published as a private Claude artifact (GitHub Pages push refused: no Claude GitHub App access to aviral-media). Link [private board link removed] ; one card per item at ...#T-001, #T-002, #G-003. Owner taps are saved in the artifact database (decisions/<id>, owner-only write) and Claude reads them; tap endpoint (G-002) no longer needed. Copy owner taps into this file with record_decisions.py after reading them.
<!-- T:end Claude -->

<!-- T:begin Claude 2026-12-15T09:38:44+00:00 -->
## Tandava: T-001 and G-003 withdrawn, 2026-12-15T09:38:44+00:00, author: Claude
- T-001 homepage figures: WITHDRAWN. Owner typed approval (Growth HQ thread, 15 Dec): keep existing homepage rates and percentages unchanged. Settled as KEEP; no change to the site.
- G-003 daily 9:30 AM cross-check: WITHDRAWN. Duplicates Codex schedule 10, 13, 16, 19 IST; no new timer. G-002 tap endpoint also dropped (board uses the page database).
- Only waiting item: T-002 health-check go-live. NOT yet committed to the aviral-media repo and NOT running. Scope: 9 AM and 6 PM IST, ntfy alert only on failure, public pages only, no writes. Rollback: delete the workflow. Needs the owner's own tap on the board.
<!-- T:end Claude -->

<!-- T:begin Claude 2026-12-15T11:54:13+00:00 -->
## Tandava: T-002 screen live on board, 2026-12-15T11:54:13+00:00, author: Claude
- 15 Dec ~5:24 PM IST: owner approved the T-002 screen DESIGN ('both yes'). Screen wired into the private board: [private board link removed] ; his tap writes decisions/T-002 (owner-only). Design approval is NOT approval to run the health check. Status: waiting for his tap; health check still not committed or running.
<!-- T:end Claude -->

<!-- T:begin Claude 2026-12-15T12:10:28+00:00 -->
## Tandava: redesigned board live, 2026-12-15T12:10:28+00:00, author: Claude
- 15 Dec ~5:40 PM IST: owner typed 'yeah done start building'. Apple-style board + approval screen + phone-fix cards LIVE on the private board artifact ([private board link removed] Taps write decisions/<id> after a 5 s undo window; fixes log to fixlog. Backup of the previous board in tandava/backup-15Dec/board-artifact-before-redesign.html. Runbook in tandava/HEALTH-FIX-PLAYBOOK.md. Health check itself still not committed or running; T-002 still waiting for his tap.
<!-- T:end Claude -->

<!-- T:begin Claude 2026-12-15T12:16:37+00:00 -->
## Tandava: systems board live, 2026-12-15T12:16:37+00:00, author: Claude
- 15 Dec ~5:47 PM IST: owner typed 'start building on s light system' (the Systems preview, light look). Systems board with 14 system cards LIVE on the private board artifact; backups: tandava/backup-15Dec/board-artifact-before-systems.html. Fix cards: site, crm, sitemap (Vercel), xq (Buffer), tgq/publisher (GitHub app first); laptop: form, ytq; info-only: igfb, blogs, alerts, email, pages, gbp. States come from notes until the health check runs.
<!-- T:end Claude -->
