#!/usr/bin/env python3
"""Free phone alerts through ntfy.sh. The topic name is the only key: it lives in the GitHub secret NTFY_TOPIC
and is never printed. An alert problem never stops or fails a publishing run."""
import datetime as dt, json, os, subprocess, urllib.request
import days
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
NAMES = {"fb": "Facebook", "ig": "Instagram", "yt": "YouTube", "threads": "Threads", "telegram": "Telegram"}
POSTED = ["posted.json", "posted_posts.json", "posted_youtube.json", "posted_threads.json", "posted_telegram.json"]

def send(title, message, topic_env="NTFY_TOPIC", click=None):
    topic = os.environ.get(topic_env, "").strip()
    if not topic:
        print(f"alerts not set up yet (no {topic_env} secret)"); return False
    try:
        msg = {"topic": topic, "title": title, "message": message, "priority": 5, "tags": ["bell"]}   # 5 = loudest
        if click: msg["click"] = click
        body = json.dumps(msg).encode()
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
            plat = "yt" if f == "posted_youtube.json" else "threads" if f == "posted_threads.json" else "telegram" if f == "posted_telegram.json" else key.rsplit(":", 1)[-1]
            out.append((NAMES.get(plat, plat), v.get("at_ist", "")[11:16]))
    return out

def reminders(now, state):
    """6 PM: still pending. 8 PM: urgent. Next morning: say it was missed (it is not moved to another day)."""
    today = now.date().isoformat(); yday = now.date() - dt.timedelta(days=1)
    left = days.pending(now.date())
    names = ", ".join(left)
    missed = days.pending(yday)
    if missed and state.get("eight") != yday.isoformat() and state.get("missed") != yday.isoformat():
        if send("Yesterday's post was missed", f"Not posted yesterday: {', '.join(missed)}. It was not moved to today."):
            state["missed"] = yday.isoformat()
    if 18 <= now.hour < 22 and state.get("six") != today:
        if left:
            if send("Today's post is still pending", f"Not out yet: {names}. It keeps trying until 11 PM."): state["six"] = today
        elif not days.on_day(now.date()) and not any(v.get("at_ist", "").startswith(today) for f in POSTED for v in load(f, {}).values()):
            if send("No post today", "No post is scheduled for today."): state["six"] = today
    if now.hour >= 22 and left and state.get("eight") != today:
        msg = f"Still not out: {names}. Last chance is before 11 PM." if now.hour < 23 else f"Missed today: {names}."
        if send("URGENT: today's post has not gone out", msg): state["eight"] = today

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
    reminders(now, state)
    if state: json.dump(state, open("alert_state.json", "w"), indent=1)

if __name__ == "__main__":
    try: main()
    except Exception as e: print("alerts skipped:", type(e).__name__)
