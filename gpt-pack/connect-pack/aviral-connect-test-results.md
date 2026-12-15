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

## Round 2: fixes for GPT re-review (F-9 AGREE, F-10 REVISE, F-11 REVISE, F-12 HOLD), run 15 Dec 2026 about 22:25 IST
Raw output: compliance2-run-after-gate.txt (111 passed, 0 failed). Older suites re-run after the change, all still passing: engine 13, features 18, webhook API 11, compliance round 1 114.

What changed in the code (all on dummy data, nothing deployed):
- One outbound gate (`Connect.gate`) that every send goes through (free text, templates, keyword replies, scheduled sends, AI text, staff-typed text). Order: empty or non-text, attachments, length, platform thread, opt-out, review hold, consent, guard, 24-hour window, test mode. Any exception inside it means NOT sent. It is checked again at send time, in the same tick as the send call, so a STOP cannot slip in between. A test counts the send call in src/ and requires exactly one.
- Ambiguous short messages are held for a person: any message of 60 characters or fewer that has a negative word (English, Hinglish, Hindi), a script we do not parse (Urdu, Punjabi, Bengali, Tamil, Gujarati, Chinese, Russian and others) or a stop-style emoji. A held thread gets no auto-reply, its scheduled messages are cancelled, and staff choose "continue" or "stop" (new `/api/review`). The buyer typing START also lifts it.
- Opt-out given on a DM before a phone number is known now carries over to that number the moment it appears.
- Guard widened to indirect claims: affordable, cheap, budget, EMI, instalments, booking or token amount, appreciation, returns, profit, invest, double, guaranteed, pakka, risk free, limited or last few plots, hurry, clear title, fully legal, dispute free, loan, scheme, special, bonus, negotiable, deal, and Hindi forms. Leetspeak, zero-width and full-width spellings of these are caught.
- A blocked message returns an approved educational fallback text that itself passes the guard and the gate. Nothing is sent without a person pressing send.

New tests (round 2): 111 total.
| Finding | Tests | What they prove |
|---|---|---|
| F-10 | 36 | 21 ambiguous or unlisted-language messages held or opted out with zero sends; auto-reply and scheduled sends stopped; staff continue/stop; hold survives restart; normal short and long messages are NOT held; DM STOP carries to a later phone number; four STOP-versus-send races including 20 parallel sends |
| F-11 | 72 | 51 indirect claims blocked; 5 normal sentences allowed; approved fallback passes; 6 AI paraphrases fall back; attachments and non-text refused; gate fails closed on an internal error and on send errors; scheduled and test-mode paths; single send chokepoint |
| F-9 | 3 | 20 simultaneous identical deliveries, 20 simultaneous different messages from one number, 50 numbers at once: counts and reconcile stay correct |

Mutation check (to show the tests can fail): removing the DM-to-phone opt-out carry-over makes 1 test fail; removing the review-hold check from the gate makes 20 tests fail. Both were restored.

Honest limits after round 2 (still true):
- Still a blocklist plus a hold rule. A new spelling, a language not in the lists, or an indirect sentence we did not think of can still pass the guard. Held messages rely on staff reading them. Over-blocking is accepted on purpose (for example "no problem, see you Saturday" as a short message is held until staff clear it).
- The 60-character rule means a long message that contains an opt-out is not held; a person reading the inbox must notice it.
- Numbers are matched on the last 10 digits, so a foreign number with the same last 10 digits would be treated as the same person. International numbers are NOT handled.
- Race tests run in one Node process. Two servers at once, database uniqueness and a real live CRM are not tested. A STOP that lands while a send is already in flight cannot recall that one message.
- Marketing-versus-service consent after START is not modelled; Connect sends no marketing templates yet.
- Phone-size browser tests (30) were not re-run after this change; the screens were not touched.

## Independent verification (F-12)
`aviral-connect-source-bundle.txt` holds the full source and all five test files in one text file (scrub-clean; digits and key names split into joined strings, behaviour identical). It was extracted into an empty folder and all five suites were run from that copy: 13, 18, 11, 114 and 111 passed. Run steps are at the top of the file. Claude still wrote both code and tests, so this is reproducible, not independent, until GPT runs it.

## Known limits from round 1 (superseded where noted above)
- The guard is a blocklist. A new misspelling, another language (Urdu, Punjabi, Bhojpuri), emoji or image text, or a creative paraphrase ("cost nothing", "kam paise mein") can still pass. A human approves every AI reply, and sending is TEST mode only.
- Strict by design: ordinary words such as "free", "approved", "loan", "rate" are blocked even in innocent sentences.
- Connect sends text only. Attachments, voice notes and images are not sent, so they are not checked.
- STOP: a short opt-out written in a language not listed will not be caught. Cross-platform suppression works only when a phone number is known.
- Not tested at all: real Meta or WhatsApp, the real CRM or Apps Script, a real Gemini call, a real phone, load, power-cut or crash recovery beyond restart-from-saved-file, two server instances running at once.
- Independent verification: none yet (see Round 2, F-12: a runnable source bundle now exists).
