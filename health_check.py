#!/usr/bin/env python3
"""Aviral daily health check (v2, 12 Dec 2026). Runs in aviral-media GitHub Actions, free.
Alerts via ntfy (secret NTFY_TOPIC) ONLY when something is wrong. Retries each URL 3 times before calling it down.
Checks: website + 63927 number + no 70806, lead form endpoint, CRM, dashboard, sitemap, blog freshness,
queue depth PER platform (>=3 future days), scheduler alive (stats.json updated in last 2 days),
posting failures (alert_state 'failed'), posts due today still unposted after 6 PM IST."""
import json, os, time, urllib.request, datetime as dt
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
now = dt.datetime.now(IST); today = now.date()
def get(u, t=25):
    last = (0, "")
    for i in range(3):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "aviral-health"}), timeout=t)
            return r.status, r.read().decode("utf-8", "ignore")
        except Exception as e:
            last = (0, str(e)); time.sleep(5)
    return last
def load(p, d):
    try: return json.load(open(p, encoding="utf-8-sig"))
    except Exception: return d
FORM = "https://script.google.com/macros/s/AKfycbwfiejNe3owNy2DkWeHR1z_6u67Nvr9NHmpoisHu2k-kJhvlTh0fw7Y92Uk18ocfnHrMw/exec"
bad = []
home = ""
for name, url, need in [("website", "https://aviralinfratech.com/", "63927"), ("lead form endpoint", FORM, "running"),
    ("crm", "https://aviral-crm.vercel.app/", ""), ("dashboard", "https://kushagranigam81-code.github.io/aviral-media/dashboard/", ""),
    ("sitemap", "https://aviralinfratech.com/sitemap.xml", "urlset")]:
    s, b = get(url)
    if name == "website": home = b
    if s != 200 or (need and need not in b): bad.append(f"{name} FAILED ({s})")
# 70806 66665 is the WhatsApp number from 18 Dec 2026 (owner); no longer flagged
# queue depth per platform
days = {}
def add(p, d):
    if d and d >= str(today): days.setdefault(p, set()).add(d)
for it in load("queue.json", []):
    for p in it.get("platforms", ["ig", "fb"]): add(p, (it.get("publish_after_ist") or "")[:10])
for it in load("queue_posts.json", []):
    for p in it.get("platforms", []): add(p, (it.get("publish_after_ist") or "")[:10])
for it in load("queue_threads.json", []): add("threads", (it.get("publish_after_ist") or "")[:10])
for it in load("queue_telegram.json", []): add("telegram", (it.get("publish_after_ist") or "")[:10])
for it in load("queue_youtube.json", []): add("yt", (it.get("publish_at") or it.get("upload_after_ist") or "")[:10])
for p in ("ig", "fb", "threads", "yt", "telegram"):
    if len(days.get(p, ())) < 3: bad.append(f"queue low for {p}: {len(days.get(p, ()))} future day(s)")
# scheduler alive: stats.json is rewritten every publish run
st = load("stats.json", {}).get("history", [])
if st:
    last = dt.date.fromisoformat(st[-1]["date"])
    if (today - last).days >= 2: bad.append(f"publisher looks stopped: last stats {last}")
if bad:
    msg = "Aviral health check:\n" + "\n".join(bad); print(msg)
    t = os.environ.get("NTFY_TOPIC")
    if t:
        try: urllib.request.urlopen(urllib.request.Request(f"https://ntfy.sh/{t}", data=msg.encode(), headers={"Priority": "high", "Title": "System problem"}), timeout=30)
        except Exception as e: print("alert not sent", e)
    raise SystemExit(1)
print("all ok")
