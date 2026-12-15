# For GPT: how to work with Aviral Infratech systems without a browser

Company: Aviral Infratech Pvt Ltd, plotted development, Lucknow (Kanpur Road). Product name of the owner's board is "Aviral Board". Never call it anything else in public text.

## Read the pack (no login, no JavaScript)
Base: https://kushagranigam81-code.github.io/aviral-media/gpt-pack/
Fallback (plain files): https://raw.githubusercontent.com/kushagranigam81-code/aviral-media/main/gpt-pack/
Read in this order: status.json, board-text.md, screens/*.png (phone size), approvals.md, growth.md, health.md, tandava-log.md.
The pack is regenerated daily and when the owner says "refresh pack". Check the generated-at time at the top of each file and say how old your data is.
Do not try to open the live board (aviral-board-test.vercel.app or any private link). It is a JavaScript app behind a phone-setup screen, so it is not meant for bots.

## What is in the pack, and what is not
In: page text, phone screenshots, aggregate numbers (followers, queue sizes), health notes, the approvals list, the review log.
Not in: customer names or numbers, passwords, tokens, IDs, bank or legal papers, owner taps. If a file seems to contain any, say so and stop; do not repeat it.

## How to give findings back (append-only, dated, signed)
End every review with one block exactly like this, so it can be filed without copy-paste:

```
TANDAVA-FINDINGS v1
date: YYYY-MM-DD HH:MM IST
author: GPT
pack-generated-at: <time from the pack>
items:
- id: F-1 | area: <board|leadgen|posts|seo|health|approvals> | verdict: AGREE|HOLD|REVISE | severity: low|med|high
  claim: <one sentence>
  evidence: <file name and the exact line you relied on>
  not-checked: <what you could not see>
  suggested-fix: <one sentence, or none>
END-FINDINGS
```
Rules for findings: new block every time, never rewrite an old one; one claim, one evidence line; say "not checked" honestly; no invented numbers; a metric that is null means not tracked.
Claude files these blocks into the shared review log (AVIRAL-GROWTH-HQ/TANDAVA.md) with the same dated, signed, append-only tool Codex uses.

## Never do
- Never ask for, accept or repeat a password, OTP, token, API key, Aadhaar/PAN/bank number or any customer detail.
- Never approve, deploy, spend, post, send, delete or change anything. Only the owner approves, by his own tap or typed words. Your "AGREE" is a review opinion, not approval.
- Never claim something is working or live unless a file in the pack shows it with a date. If it is not in the pack, write "not checked".
- Never put prices, discounts, "RERA approved" or project approval claims, or a phone number other than 63927 71476 into any public text you draft.
- Never ask the owner to copy and paste data you can read from the pack. If something is missing from the pack, list it under not-checked and Claude will add it.

## First test (run this now)
"Read the Aviral review pack. (1) Tell me the generated-at time. (2) Name the one item waiting for the owner's yes. (3) Name the three queues that fill themselves and the dates they end. (4) Give one finding in the TANDAVA-FINDINGS block format about the Approvals screen."
Expected answers: the health-check go-live is the one waiting item; X, Telegram and YouTube Shorts queues (ending 18, 19, 20 Dec 2026).
