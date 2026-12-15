#!/usr/bin/env python3
"""Aviral health WATCH (prepared 15 Dec 2026, not deployed). Runs every 30 min in GitHub Actions (free, public repo).
Complements health_check.py (9 AM + 6 PM IST), which is NOT changed.
Alerts via ntfy (secret NTFY_TOPIC) ONLY when a live service is down, with a tap-to-fix link to the Aviral Board.
No message when everything is OK. Anti-spam:
  - same problem alerts at most every 4 h for the first 3 alerts, then every 12 h, until it is fixed;
  - a problem that is fixed is forgotten (no 'recovered' message);
  - snooze: alert_snooze.json {"<key>": "<ISO time until>"} suppresses that key (written only after the owner taps Not now);
  - quiet hours 11 PM to 6 AM IST: problems are tracked, the first alert goes out at 6 AM.
Checks only things that can break between the 9 AM and 6 PM runs: website, lead form, CRM, sitemap, dashboard.
State file (path in WATCH_STATE, default .watch/state.json) is kept between runs by actions/cache. Never exits non-zero.
Test hooks: WATCH_URLS (JSON list of [key,url,need,code]), WATCH_NOW (ISO time), WATCH_DRY=1 (print instead of sending)."""
import json, os, time, urllib.request, datetime as dt
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
BOARD = "https://claude.ai/artifact/AZ7wjbUZftXXWQP2C1LtXh"
FORM = "https://script.google.com/macros/s/AKfycbwfiejNe3owNy2DkWeHR1z_6u67Nvr9NHmpoisHu2k-kJhvlTh0fw7Y92Uk18ocfnHrMw/exec"
CHECKS = [("website", "https://aviralinfratech.com/", "63927", "site"),
          ("crm", "https://aviral-crm.vercel.app/", "", "crm"),
          ("sitemap", "https://aviralinfratech.com/sitemap.xml", "urlset", "sitemap"),
          ("lead form", FORM, "running", "form"),
          ("dashboard", "https://kushagranigam81-code.github.io/aviral-media/dashboard/", "", "dashboard")]
if os.environ.get("WATCH_URLS"): CHECKS = [tuple(x) for x in json.loads(os.environ["WATCH_URLS"])]
now = dt.datetime.fromisoformat(os.environ["WATCH_NOW"]) if os.environ.get("WATCH_NOW") else dt.datetime.now(IST)
if now.tzinfo is None: now = now.replace(tzinfo=IST)
SPATH = os.environ.get("WATCH_STATE", ".watch/state.json")
RETRIES = int(os.environ.get("WATCH_RETRIES", "3")); PAUSE = int(os.environ.get("WATCH_PAUSE", "5"))

def get(u, t=25):
    last = (0, "")
    for i in range(RETRIES):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "aviral-health-watch"}), timeout=t)
            return r.status, r.read().decode("utf-8", "ignore")
        except Exception as e:
            last = (getattr(e, "code", 0) or 0, str(e)[:80])
            if i < RETRIES - 1: time.sleep(PAUSE)
    return last
def load(p, d):
    try: return json.load(open(p, encoding="utf-8-sig"))
    except Exception: return d

state = load(SPATH, {}); snooze = load("alert_snooze.json", {})
bad = {}
for key, url, need, code in CHECKS:
    s, b = get(url)
    if s != 200 or (need and need not in b): bad[key] = (s, code)
for k in list(state):                      # fixed problems are forgotten
    if k not in bad: del state[k]
quiet = now.hour >= 23 or now.hour < 6
send = []
for k, (s, code) in bad.items():
    st = state.setdefault(k, {"first": now.isoformat(), "alerts": 0, "last": None})
    until = snooze.get(k)
    if until:
        try:
            if now < dt.datetime.fromisoformat(until).astimezone(IST): continue
        except Exception: pass
    gap = dt.timedelta(hours=4 if st["alerts"] < 3 else 12)
    due = st["last"] is None or now - dt.datetime.fromisoformat(st["last"]) >= gap
    if due and not quiet: send.append((k, s, code))
for k, s, code in send:
    msg = f"{k} is not working (status {s}). Tap to fix from your phone."
    if os.environ.get("WATCH_DRY") or not os.environ.get("NTFY_TOPIC"):
        print("ALERT:", msg, "|", BOARD + "#fix-" + code)
        ok = bool(os.environ.get("WATCH_DRY"))
    else:
        try:
            urllib.request.urlopen(urllib.request.Request(f"https://ntfy.sh/{os.environ['NTFY_TOPIC']}", data=msg.encode(),
                headers={"Priority": "high", "Title": "Needs you: " + k, "Click": BOARD + "#fix-" + code}), timeout=30)
            ok = True
        except Exception as e:
            print("alert not sent", e); ok = False
    if ok:
        state[k]["alerts"] += 1; state[k]["last"] = now.isoformat()
os.makedirs(os.path.dirname(SPATH) or ".", exist_ok=True)
json.dump(state, open(SPATH, "w"), indent=1)
print("problems:", sorted(bad) or "none", "| alerts sent:", [k for k, _, _ in send] if send else "none", "| quiet hours" if quiet else "")
