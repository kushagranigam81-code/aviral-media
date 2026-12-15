# Aviral Connect (dummy-data build)
Own WhatsApp + multi-platform lead inbox on Meta Cloud API, reusing the Aviral CRM as the single store. NOT deployed, no real WhatsApp, no real CRM (tests use FakeCrm that mimics apiIngest rules).
Run: `node src/server.js` (http://127.0.0.1:8787, dummy data; demo sign-in Danish 123456 / Kushagra 654321, DUMMY ONLY).
Tests: `node test/run.js` (13 engine), `node test/run2.js` (18 brief/AI/auth/channels/persistence/all-leads), `node test/api.js` (11 signed webhooks), `node test/e2e.js URL SHOTDIR [dark]` (30 phone-size browser; needs Chrome + playwright).
Env (never commit): META_APP_SECRET, META_VERIFY_TOKEN, TG_SECRET, SESSION_SECRET, GEMINI_API_KEY (optional; template fallback). Webhooks are closed (503/403) until set.
Parts: src/connect.js engine, score.js (buy-readiness, brief), ai.js (suggest + guard), auth.js (signed sessions, lockout), channels.js (Meta lead ads, FB/IG DM, Telegram parsers), store.js (File/Mem), crm.js (FakeCrm, HttpCrm unverified).
CRM patches (NOT deployed, column names unverified): crm-patch/Crm-leadstatus-patch.gs (apiLeadStatus, apiLeadList).
Before live: real login via CRM team list (demo users must go), persistence in Sheet tabs or a DB (FileStore is local only), HttpCrm wiring, Meta token/webhook subscription, deploy on a protected URL.
