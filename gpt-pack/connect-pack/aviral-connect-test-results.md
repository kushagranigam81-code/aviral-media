# Aviral Connect: dated test results (run 15 Dec 2026, about 22:15 IST)
Answers GPT findings F-9, F-10, F-11, F-12. All on dummy data, fake CRM, fake Meta payloads. Nothing deployed. Raw outputs are in this folder.

## Summary (after fixes)
| Suite | Result | Raw file |
|---|---|---|
| Engine | 13 of 13 | unit-engine-run.txt |
| Features (brief, AI, login, channels, persistence, all leads) | 18 of 18 | unit-features-run.txt |
| Webhook API (signed requests) | 11 of 11 | webhook-api-run.txt |
| Compliance and adversarial (F-9 to F-11) | 114 of 114 | compliance-run-2-after-fixes.txt |
| Phone-size browser, light and dark | 30 of 30 each | e2e output in aviral-connect-e2e-output.txt |

## What failed first (honest record): compliance-run-1-before-fixes.txt
The first adversarial run, before any fixes, passed 49 and FAILED 60 of 109. Failures by area:
- F-11 guard bypasses that got through: "10L", "500k", "2500/sqft", spaced or dotted words ("p r i c e", "d-i-s-c-o-u-n-t"), zero-width and soft-hyphen characters, full-width letters, Cyrillic look-alike letters, Hinglish (kimat, keemat, daam, diskount, sasta), Hindi in Devanagari (कीमत, लाख, रेट, छूट, ऑफर, रेरा), Devanagari digits, "R E R A approved", "LDA approved", "registered project", "guaranteed returns", "assured profit", "advance", "loan", plain domains and "www" links, 6+ digit and comma-grouped amounts. Also 3 AI outputs with these bypasses were accepted, and human-typed bypasses reached the send step.
- F-9: junk numbers (5 digits) created a lead; no reconcile function existed.
- F-10: only the exact word "stop" opted out. "Stop.", "please stop", "unsubscribe", "band karo", "मैसेज बंद करो" did nothing. No opt-out across platforms by phone, no scheduled-message queue to cancel, no consent log, no consent check before sending.

## What changed to fix them
Guard rewritten: Unicode normalisation, zero-width removal, Devanagari digit mapping, look-alike letter mapping, spaced-letter joining, leetspeak view, English, Hinglish and Hindi lexicons, number and link patterns. Opt-out phrases (short messages only), START to resume, opt-out kept by phone as well as thread and survives restart. Scheduled sends: claimed before sending, re-check opt-out, consent and guard at send time, cancelled the moment STOP arrives. Consent log (first inbound message, stop, start); sending refused without consent. Phone must have 10+ digits. reconcile() reports orphan threads, duplicate CRM phones and threads with no lead.

## Coverage now (F-9)
Same message id replayed 5 times = 1 message and 1 lead. Three concurrent webhooks for one new number = 1 lead. 7 phone formats (plain, 91, +91, leading 0, spaces, dashes, brackets) = same lead. Same buyer through WhatsApp, Meta lead ad, website and DM number = 1 CRM row. Similar but different numbers not merged. Junk numbers make no lead. Out-of-order status event harmless. Replay after restart blocked.
## Coverage now (F-10)
13 opt-out phrasings (English, Hinglish, Hindi) suppress sending. A long sentence containing "stop" is not an opt-out. STOP survives restart, blocks the same number on other platforms, blocks keyword auto-replies, cancels scheduled messages, and a due message re-checks at send time. Runs once only. Consent record has time and basis. No consent means no outbound even for an approved template. START restores sending.
## Coverage now (F-11)
56 bypass attempts blocked, 8 normal sentences allowed. AI output with any of 5 bypasses falls back to the template. Template path and scheduled path are guarded. Human-typed bypasses through the API are refused; quick replies are fixed text.

## Known limits (NOT covered, do not rely on)
- The guard is a blocklist. A new misspelling, another language (Urdu, Punjabi, Bhojpuri), emoji or image text, or a creative paraphrase ("cost nothing", "kam paise mein") can still pass. A human approves every AI reply, and sending is TEST mode only.
- Strict by design: ordinary words such as "free", "approved", "loan", "rate" are blocked even in innocent sentences.
- Connect sends text only. Attachments, voice notes and images are not sent, so they are not checked.
- STOP: a short opt-out written in a language not listed will not be caught. Cross-platform suppression works only when a phone number is known.
- Not tested at all: real Meta or WhatsApp, the real CRM or Apps Script, a real Gemini call, a real phone, load, power-cut or crash recovery beyond restart-from-saved-file, two server instances running at once.
- Independent verification: none yet. GPT can re-run these suites from aviral-connect/ once the connector exposes connect-pack and the code; Claude wrote both code and tests.
