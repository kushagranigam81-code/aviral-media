#!/usr/bin/env python3
"""What is scheduled for a given day. Owner's rule: a post's time may move, its day may not."""
import datetime as dt, json
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
NAMES = {"fb": "Facebook", "ig": "Instagram", "yt": "YouTube", "threads": "Threads", "telegram": "Telegram"}

def load(path, default):
    try: return json.load(open(path, encoding="utf-8-sig"))
    except Exception: return default

def entries():
    """Every dated (platform, due time, already posted?) in the three queues."""
    reels, posts, yt = load("posted.json", {}), load("posted_posts.json", {}), load("posted_youtube.json", {})
    out = []
    def add(when, plat, done):
        try: due = dt.datetime.fromisoformat(when).replace(tzinfo=IST)
        except (TypeError, ValueError): return
        out.append((plat, due, done))
    for it in load("queue.json", []):
        for p in it.get("platforms", ["ig", "fb"]):
            if p in ("ig", "fb"): add(it.get("publish_after_ist"), p, f"{it.get('file')}:{p}" in reels)
    for it in load("queue_posts.json", []):
        for p in it.get("platforms", []):
            if p in ("ig", "fb") and not (p == "ig" and it.get("type") == "text"):
                add(it.get("publish_after_ist"), p, f"{it.get('id')}:{p}" in posts)
    for it in load("queue_youtube.json", []):
        if not it.get("publish_at"): add(it.get("upload_after_ist"), "yt", it.get("id") in yt)
    th = load("posted_threads.json", {})
    for it in load("queue_threads.json", []): add(it.get("publish_after_ist"), "threads", it.get("id") in th)
    tg = load("posted_telegram.json", {})
    for it in load("queue_telegram.json", []): add(it.get("publish_after_ist"), "telegram", it.get("id") in tg)
    return out

def on_day(day):
    return [e for e in entries() if e[1].date() == day]

def pending(day):
    """Platform names that still have something unposted for that day."""
    return sorted({NAMES[p] for p, _, done in on_day(day) if not done})
