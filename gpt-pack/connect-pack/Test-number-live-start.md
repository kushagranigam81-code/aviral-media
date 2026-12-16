---
name: Test-number-live-start
description: How to start Aviral Connect live without 70806 66665 or a new SIM (Meta free test number)
---
# Start Aviral Connect live without 70806 66665 (15 Dec 2026)

## Why 70806 66665 cannot be the start
70806 66665 runs on the WhatsApp Business app. A number can live in the Business app OR on the Cloud API, not both, unless Coexistence is on. Coexistence needs a Tech Provider app and Meta's Embedded Signup. Whether our own Tech Provider app may onboard our own number is not documented either way (checked 15 Dec). Moving the number off the Business app would lose its chat app and tools: we do not do that.

## The routes
| Route | What it needs | Cost | Risk to 70806 | Verdict |
|---|---|---|---|---|
| A. Meta free test number | A Meta developer app on our verified portfolio, a public HTTPS webhook | Free | None | START HERE: tests everything except a real customer number |
| B. New SIM as the real number | New SIM, register on Cloud API, templates approved | SIM one time, then Meta message fees | None | Go-live route for associates and bulk sends |
| C. Coexistence on 70806 | Tech Provider app, App Review, Embedded Signup, 6 months chat sync | Free apart from Meta fees | Medium: unproven for our own number | Try later, only after A works |
| D. Migrate 70806 off the Business app | n/a | n/a | High: loses the Business app | NOT doing this |

## Code status
Built today and tested with a fake Meta (src/wasend.js, 5 new tests): the real Graph API text sender, switched on only when WA_TOKEN and WA_PHONE_ID are set. Not built: a real database (the server still uses a file/memory store, so a Vercel serverless deploy loses data between calls: the first live test should run on a small always-on host or locally behind a tunnel, decision for the deploy card), real CRM sign-in (demo logins are dummy and must be replaced before the address is shared).

## What route A can and cannot prove
Can: the real Meta webhook with the signature check, our inbox, Today list, AI brief, replies inside the 24 hour window, STOP handling, scheduled sends, the review hold.
Cannot: a real customer's number (the test number only talks to numbers you add as allowed recipients, Meta's console shows the limit, about 5), approved marketing templates, the real CRM write (see step 7), a public brand name or blue tick.
Not re-verified today: the exact recipient cap and any daily limit on the test number. Read them on the API Setup screen.

## Owner steps (no secrets in chat, ever)
Meta's guide: developers.facebook.com/documentation/business-messaging/whatsapp/get-started (updated 11 Dec 2026).
1. Open developers.facebook.com/apps and press Create App.
2. Name it "Aviral Connect Test", pick the use case "Connect with customers through WhatsApp", choose the portfolio Aviral Infratech Pvt Ltd (verified 12 Dec). Create app.
3. Press Start using the API. On API Setup, create or select a WhatsApp Business account. Meta gives a test number automatically.
4. In the "To" box add your own personal WhatsApp number and any staff test numbers as allowed recipients (each gets a code on its own phone).
5. Press Generate access token only to send the first hello_world message. That token expires; do not paste it anywhere.
6. Secrets: for real use make a System user (Business Settings, System users, assign the app and the WhatsApp account, permissions whatsapp_business_messaging and whatsapp_business_management) and generate a token. Put these into Vercel environment variables yourself, never into chat. Exact names Connect reads: WA_TOKEN (the system user token), WA_PHONE_ID (the test number's Phone number ID shown on API Setup, not a secret), META_APP_SECRET (App settings, Basic, App secret), META_VERIFY_TOKEN (a random phrase you choose), SESSION_SECRET (random), TEST_NUMBERS (comma list of your allowed phones, 10 digits each; Connect stays in TEST mode and only sends to these). Optional: GEMINI_API_KEY.
7. CRM: first run with the fake CRM only (no real leads). A message from your own number would be skipped by the CRM own-number guard anyway. A real CRM test needs a non-staff test number and the Apps Script version tap, later.
8. Webhook: I deploy Connect behind a protected address (your card tap, Vercel). In the app, Configuration, Webhooks, paste Callback URL (I give it) and your WA_VERIFY_TOKEN, press Verify, then subscribe to the "messages" field.
9. From your allowed phone send "hi" to the test number. It must appear in the Connect inbox; reply from Connect and it arrives on your phone.

Nothing is bought. Nothing touches 70806 66665, 63927 71476 or WATI.

## Recommendation
Do A now (free, one evening). Order the new SIM in parallel so B is ready for associates. Park C until A works and a Tech Provider app is worth the review time. Never D.

## What I still need from you
Only your tap to deploy Connect to a protected address (I prepare it and show the card). Everything else above is yours on Meta's screens.
