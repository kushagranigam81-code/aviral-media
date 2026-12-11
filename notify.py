#!/usr/bin/env python3
"""Free phone alerts through ntfy.sh. The topic name is the only key: it lives in the GitHub secret NTFY_TOPIC
and is never printed. An alert problem never stops or fails a publishing run."""
import datetime as dt, json, os, subprocess, urllib.request
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
NAMES = {"fb": "Facebook", "ig": "Instagram", "yt": "YouTube"}
POSTED = ["posted.json", "posted_posts.json", "posted_youtube.json"]
QUEUES = ["queue.json", "queue_posts.json", "queue_youtube.json"]

def send(title, message):
    topic = os.environ.get("NTFY_TOPIC", "").strip()
    if not topic:
        print("alerts not set up yet (no NTFY_TOPIC secret)"); return False
    try:
        body = json.dumps({"topic": topic, "title": title, "message": message, "priority": 5, "tags": ["bell"]}).encode()   # 5 = loudest
        urllib.request.urlopen(urllib.request.Request("https://ntfy.sh/", body, {"Content-Type": "application/json"}), timeout=30).read()
        print("alert sent:", title); return True
    except Exception as e:
        print("alert not sent:", type(e).__name__); return False

def load(path, default):
    try: return json.load(open(path, encoding="utf-8-sig"))
    except Exception: return default

def before(path):
    r = subprocess.run(["git", "show", "HEAD:" + path], capture_output=True, text=True)
    try: return json.loads(r.stdout) if r.returncode == 0 else {}
    except ValueError: return {}

def new_posts():
    out = []
    for f in POSTED:
        old = before(f)
        for key, v in load(f, {}).items():
            if key in old: continue
            plat = "yt" if f == "posted_youtube.json" else key.rsplit(":", 1)[-1]
            out.append((NAMES.get(plat, plat), v.get("at_ist", "")[11:16]))
    return out

def day_status(today):
    """(something went out today, something is scheduled today)"""
    sent = any(v.get("at_ist", "").startswith(today) for f in POSTED for v in load(f, {}).values())
    due = any(str(i.get("publish_after_ist") or i.get("publish_at") or i.get("upload_after_ist") or "").startswith(today)
              for f in QUEUES for i in load(f, []))
    return sent, due

def main(now=None):
    now = now or dt.datetime.now(IST); today = now.date().isoformat()
    if os.environ.get("TEST_ALERT") == "1":
        send("Aviral test alert", "Phone alerts are working."); return
    for plat, at in new_posts():
        send("Post published", f"{plat}: your post went out at {at}.")
    if os.environ.get("EVENT") != "schedule": return       # manual test runs stay quiet
    state = load("alert_state.json", {})
    if os.environ.get("JOB_STATUS") == "failure" and state.get("failed") != today:
        if send("Post problem", "A post failed or was blocked by the safety check. It is retried today. Open GitHub Actions to see why."):
            state["failed"] = today
    if 18 <= now.hour < 21 and state.get("quiet") != today:
        sent, due = day_status(today)
        if not sent:
            msg = "Today's post has not gone out yet." if due else "No post is scheduled for today."
            if send("No post today", msg): state["quiet"] = today
    if state: json.dump(state, open("alert_state.json", "w"), indent=1)

if __name__ == "__main__":
    try: main()
    except Exception as e: print("alerts skipped:", type(e).__name__)
