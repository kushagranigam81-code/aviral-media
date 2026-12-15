# Aviral Connect: test results (15 Dec 2026)
## Code (aviral-connect/, Node, no deps): 13 of 13 pass with dummy data
Signature check, inbound message to CRM lead, repeat number = one lead and one thread, Meta retry ignored, own/staff numbers never leads, load-balanced assignment skipping offline staff, CRM status/owner change shown in inbox, STOP opt-out, RERA/price/offer/link/income guard (inbound-independent, also on outgoing), 24h window rule, test mode owner-number only, no double auto-reply after a phone reply (coexistence echo).
## Previews
8 HTML screens rendered at 390x844 and checked visually; one nav bug fixed.
## NOT tested
Real Meta or WhatsApp, real phone, live CRM (tests use a fake CRM that mimics apiIngest rules, not the real Apps Script), HttpCrm adapter, leadStatus Apps Script patch (not deployed), AI suggestions, inbox UI wiring, coexistence.
