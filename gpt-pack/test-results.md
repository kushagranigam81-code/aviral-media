# Test results and known bugs (copy of AVIRAL-GROWTH-HQ/BUG-TRACKER.md)
Generated 15 Dec 2026 07:37 PM IST. Anything not listed as tested was NOT tested.

# BUG-TRACKER

Created 15 Dec 2026. Shared by Claude and Codex. Rules: no credentials, tokens, private customer data or confidential IDs here. Never overwrite the other assistant's unfinished work: append under your own heading with date and author.

## Findings reported by Codex (15 Dec 2026), status UNVERIFIED until Claude confirms
1. Lead forms can show success even when submission fails.
2. GA4 may record failed submissions as conversions.
3. Same submission endpoint across 64 website pages.
4. Homepage brochure form does not support international mobile numbers.
5. Homepage market prices and historical appreciation figures need review against the pre-RERA marketing rules.
6. End-to-end CRM delivery needs verification.

## Claude, 15 Dec 2026: independent read of the live homepage (read-only; lead-capture/CRM thread owns the fix and the CRM chain test, link its entries here)
1. CONFIRMED. The brochure form posts with fetch mode no-cors, catches and ignores every error, then always hides the form, shows the thank-you panel and downloads the brochure. A failed or timed-out (6 s abort) submit looks successful.
2. CONFIRMED by code. aviral-track.js fires GA4 `generate_lead` when the thank-you panel (#gdone) loses its hidden attribute, which happens after the swallowed failure, so failed submits count as leads. Click events (call, WhatsApp, brochure, paper check) are fine as click events.
3. PARTLY VERIFIED. The same Apps Script URL is hard-coded in the homepage script; a page-by-page count of 64 was not re-run (UNVERIFIED). Chat widget and opt-in use their own paths.
4. CONFIRMED. Validation regex `^[6-9]\d{9}$` and the placeholder "10-digit number" reject international numbers.
5. CONFIRMED present. Homepage Market sheet shows a per-sq-ft listing range and a "1-year change" percentage for Banthra Sikander Pur. Conflicts with the no-price pre-RERA rule; needs the owner's call on removal (suggest removing the figures and keeping the guide text).
6. NOT VERIFIED here (cloud shell cannot post to the live endpoint or read the sheet). Needs the lead-capture thread's test.
Proposed fix design (not built): receipt-gated success (endpoint returns an id), retry with a local queue, one idempotency key per submit, intl phone (country code + 7-15 digits), GA4 lead only on receipt, daily reconciliation of site submissions vs CRM rows. Backup: current live files and deployment id before any change; rollback = reassign alias to the previous production deployment.

## Claude verification, 15 Dec 2026 (thread "Verify and fix lead capture and CRM delivery")
Method: read-only on the live site and sheets; page-only simulation (fetch stubbed inside the page, nothing sent to the real endpoint); source read from the live Apps Script editor and Vercel deployment dpl_9SFNbjzH6nrh42DKHqSowtFywCKy. Fix pack: /mnt/project-files/leadgen/lead-capture-v2/ (prepared, tested, NOT deployed).

| # | Finding | Status | Evidence |
|---|---|---|---|
| 1 | Lead forms show success when submission fails | CONFIRMED (all 3 form types) | Homepage brochure form: with the network call forced to fail, page showed "Thank you. Your download has started. Our team will reach you on WhatsApp shortly", downloaded the brochure and set the "already submitted" flag so the form never reappears. Code: POST uses `mode:'no-cors'`, `catch(x){}` swallows every error, success UI runs after. Same pattern in the 63 checklist forms and the chat widget. Server (v1 Apps Script) answers `{"ok":true}` for anything, even an empty post, with no receipt and no validation. |
| 2 | GA4 can record failed submissions as conversions | CONFIRMED | In the same failed run `generate_lead` was pushed (1 event). Cause: `aviral-track.js` fires it when `#gdone` is unhidden; checklist and chat call `gtag('generate_lead')` right after the swallowed error. GA4 data 3-15 Dec: generate_lead = 4 (all on 10 Dec) while Sheet1 holds 1 row for 10 Dec (a TEST row) and no genuine row on any date: GA count is higher than saved leads. Consistent with the bug; other 10 Dec events were tests so this is not proof of lost customers. |
| 3 | Same endpoint on 64 pages | CONFIRMED, with a nuance | 64 of 65 sitemap URLs carry the endpoint inline (homepage + 63 guides); chat widget file carries it too. It is a single point of failure and one URL change means regenerating 64 pages. Fix: endpoint now lives in one file (lead-client.js); old inline handlers never run. The Apps Script web app keeps the same URL. |
| 4 | Homepage brochure form rejects international numbers | CONFIRMED (also checklist forms and chat widget) | Regex `^[6-9]\d{9}$` after stripping 91/0, prepends '+91 '. NRI buyers cannot submit. The CRM script already supports international numbers (intlDigits_), the form blocked them. Fix: +country code accepted (8-15 digits) on brochure and checklist forms; chat widget still Indian-only (open). |
| 5 | Homepage prices and appreciation vs pre-RERA rule | CONFIRMED, homepage only | Hero market card and "Market sheets" section show Rs 750-1,800/sq ft, +2.65% and +78% "1-year change", ~Rs 4,100/sq ft, ~Rs 6,700/sq ft, "Rs 50 lakh buys...", plus "micro-market prices" in meta description. Third-party listing data with sources, but still prices and percentage rises. No such text on the other 64 pages. Replacement copy in homepage-compliant-copy.md. Not published. Owner decides if third-party rates may stay. |
| 6 | End-to-end CRM delivery needs verification | PARTLY VERIFIED | Path: page > lead-form Apps Script > Sheet1 > CRM crmFastSync (every minute, reads Sheet1 A-F, skips names starting TEST) > Call queue. Counts 15 Dec: Sheet1 = 3 data rows (2 TEST, 1 owner test with a junk email, none from a real visitor); Call queue = 15 rows, 0 with source "Website form" (sources are phone, WhatsApp, portals, Instagram). So no genuine website lead has ever reached the CRM 3-15 Dec, and the 3 test rows were correctly not duplicated. GA4 shows 9 click_brochure events 11-14 Dec and no genuine completed form. NOT verified: a live end-to-end test with a TEST lead (not run to avoid mail to the owner and sheet writes before approval); the live CRM sync trigger state (the local Crm.gs copy is older than live). New reconcileLeads() in the v2 script will flag any website lead missing from the CRM. |

### Additional findings by Claude
- A: Brochure gate flag `av_bro` is set even on failure, so a visitor whose submit failed gets the brochure ungated on every later visit and the lead is lost. Fixed in v2 (flag only after receipt).
- B: Chat widget lead hook has the same fire-and-forget pattern; v2 reroutes it, but its own thank-you still appears immediately and only Indian numbers pass its input check.
- C: No server-side validation, no duplicate protection, no lock: simultaneous posts can collide, a double tap creates two rows and two mails. Fixed in v2 script.
- D: Website email alert subject says "New brochure lead" even for checklist leads; v2 says "New website lead" and marks NRI.
