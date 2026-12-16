# Aviral Connect: progress (15 Dec 2026)
Owned WhatsApp lead-management platform. Read-only summary for review. No secrets, no personal numbers.

## Scope (owner spec)
Shared inbox, AI assistant, lead qualification, staff assignment, analytics, consent management, duplicate prevention, RERA safeguards. Official Meta WhatsApp Cloud API. Reuses Aviral CRM (Apps Script + Vercel) and the wa-outbound code. Dummy data only. Onyx, champagne gold, ivory, mobile-first.

## Status
- DONE: architecture note, 8 phone previews, core engine in aviral-connect/ (webhook parse+signature, inbox threads, assignment, consent, guard, CRM two-way adapter) with 13 passing dummy-data tests.
- WAITING: owner design approval. No implementation yet.
- NOT DONE: inbox UI wiring, AI suggestions, analytics screen data, live CRM link (needs owner tap).
- Rules: no paid subscription, no live number migration, no production deploy without the owner's specific approval.

## Coexistence (checked 15 Dec 2026 against Meta docs)
- Documented: Business app number can run with Cloud API at once; India numbers supported since 5 May 2025; Business app version 2.24.17 or higher; chats of last 6 months and contacts can sync; broadcast lists become read-only.
- Documented requirement: the app running Embedded Signup must belong to a Solution Partner or Tech Provider. A plain Cloud API app cannot switch it on.
- NOT documented: whether our own Tech Provider app may onboard our own number. Cannot be verified without trying (needs Tech Provider setup and App Review). Meta business verification is DONE (verified 12 Dec 2026); the paid Meta Verified badge check is separate.
- Webhooks needed for coexistence: account_update, history, smb_app_state_sync, smb_message_echoes (so the inbox sees replies sent from the phone and does not answer twice).
- Without a Tech Provider path, options are: keep the main number on the Business app plus free app tools, run Connect on a new number, or use a partner that supports Business app onboarding.

## Design decisions
Duplicate prevention: one thread per phone number hash, merge with existing CRM lead. Consent: first inbound message opens the 24h window; outbound outside the window only approved templates; STOP honoured at once. RERA: guard blocks prices, offers and approval claims until a project is registered. Number hiding stays set aside per owner (6.36 PM 13 Dec).
