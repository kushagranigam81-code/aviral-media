# Aviral Connect: milestones and joint test plan (15 Dec 2026)
Answers review finding F-6. Status words: DONE, IN PROGRESS, WAITING OWNER, NOT STARTED. Only the owner approves spend, live migration and production deploys.

## Milestones
| # | Milestone | Status | Evidence |
|---|---|---|---|
| M1 | Research + architecture note | DONE | Own-WATI-plan.md, Own-WATI-architecture.md |
| M2 | 8 phone-size design previews | DONE, WAITING OWNER design approval | previews/1..8 |
| M3 | Core engine on dummy data: webhook parse and signature, threads, assignment, consent, duplicate guard, RERA guard, CRM two-way adapter | DONE | aviral-connect/ , 13 of 13 tests |
| M4 | Read-only CRM status function (apiLeadStatus patch) | WRITTEN, WAITING OWNER tap to deploy | crm-patch/ |
| M5 | Inbox app (list, chat, quick replies, assignment, CRM status, templates + guard tester, insights, safety) on dummy data, phone-size browser run | DONE (dummy data, fake CRM) | aviral-connect/app, test/e2e.js, 14 of 14 |
| M6 | AI brief + suggestions (Gemini key optional, template fallback) with guard | DONE on dummy data; real Gemini call untested | test/run2.js |
| M7 | Today list, pipeline, All leads from every platform, analytics | DONE on dummy data | e2e 30 of 30 |
| M7b | Channel receivers: Meta lead ads, FB/IG DM, Telegram, signed webhooks, login | DONE on dummy data; real platforms untested | test/api.js 11 of 11 |
| M7c | Round 2 for GPT re-review: one fail-closed outbound gate, review hold for ambiguous opt-outs, indirect-claim guard, send-time race tests, runnable source bundle | DONE on dummy data (111 new tests); not pushed, owner yes needed | compliance2-run-after-gate.txt |
| M8 | Coexistence feasibility on the main Business app number | BLOCKED: needs a Tech Provider app (Meta business verification is DONE, verified 12 Dec 2026); own-number onboarding undocumented | |
| M9 | Go-live on a new SIM number: Meta token as secret, webhook subscribed, production deploy | WAITING OWNER (SIM, tap) | |

## Joint test plan (Claude builds, GPT reviews from the pack)
1. After each milestone Claude updates aviral-connect-test-results.md with pass/fail counts and what was NOT tested.
2. GPT reviews the pack, files findings in the TANDAVA-FINDINGS format; Claude fixes or answers each.
3. Test layers: unit tests (fake Meta payloads, fake CRM) then phone-size browser run with old saved data and reload, then Meta test number (no real customers), then owner phone. Each layer must pass before the next.
4. Never claimed tested unless run. Real WhatsApp and live CRM are untested today.

## tasks.md wording to use
"Aviral Connect (own WhatsApp lead platform): in dummy-data build, 13 tests passing, previews awaiting owner approval. Live steps (new SIM, Meta token, CRM Apps Script version, production deploy, any spend) each need the owner's own tap. Coexistence on the main number is blocked on Tech Provider status."
| M9 | Live start without 70806 66665 or a new SIM: Meta free test number, webhook, inbox | PLANNED, owner steps in Test-number-live-start.md; nothing set up | |
