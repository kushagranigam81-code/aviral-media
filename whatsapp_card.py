#!/usr/bin/env python3
"""WhatsApp Channel has no posting API, so a person posts it by hand. This sends that person (Sahil) one phone alert a day
with a link to a ready-to-copy page, and reminds the owner at 8 PM only if Sahil has not pressed Done.
Secrets (env only): NTFY_TOPIC_SAHIL (Sahil's own alert topic), NTFY_TOPIC_DONE (where the page's Done button reports),
NTFY_TOPIC (the owner's alerts). Nothing here is printed. The content is the same checked content that goes to Facebook and Instagram."""
import datetime as dt, json, os, urllib.request
import days, notify
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
PAGE = "https://kushagranigam81-code.github.io/aviral-media/sahil/"
BAD = ["rera", "₹", "lakh", "lac ", "per sq", "discount", "offer"]
READY_FROM, NUDGE_FROM = (12, 45), 20          # alert at about 12:45 PM; owner reminder from 8 PM

def wa_items(today):
    """Updates written for the WhatsApp Channel itself (queue_whatsapp.json). When there is one today, it is used instead of the Instagram/Facebook captions."""
    return [(it.get("id"), it.get("text", ""), str(it.get("publish_after_ist", ""))[11:16] or None) for it in days.load("queue_whatsapp.json", []) if str(it.get("publish_after_ist", "")).startswith(today)]

def todays_items(today):
    own = wa_items(today)
    if own: return [(n, t) for n, t, _ in own]
    out = []
    for f, key in (("queue_posts.json", "id"), ("queue.json", "file")):
        for it in days.load(f, []):
            if str(it.get("publish_after_ist", "")).startswith(today): out.append((it.get(key), it.get("caption", "")))
    return out

def content_ok(items):
    """Same rules as the other publishers: only the public number, no prices or RERA."""
    for name, cap in items:
        low = cap.lower()
        if any(b in low for b in BAD): return f"banned text in {name}"
        if ("63927 71476" not in cap and "6392771476" not in cap and "70806 66665" not in cap and "7080666665" not in cap): return f"{name} lacks the public number"
    return ""

def done_today(today, topic):
    try:
        r = urllib.request.urlopen(f"https://ntfy.sh/{topic}/json?poll=1&since=24h", timeout=30).read().decode()
        return any(f"done {today}" in (json.loads(l).get("message") or "") for l in r.splitlines() if l.strip())
    except Exception as e:
        print("done check skipped:", type(e).__name__); return None

def main(now=None):
    now = now or dt.datetime.now(IST); today = now.date().isoformat()
    sahil, done = os.environ.get("NTFY_TOPIC_SAHIL", "").strip(), os.environ.get("NTFY_TOPIC_DONE", "").strip()
    if not sahil or not done: print("WhatsApp card not set up yet (Sahil's topics missing)"); return
    state = notify.load("alert_state.json", {})
    items = todays_items(today)
    ready = READY_FROM
    own = [w for _, _, w in wa_items(today) if w]
    if own: h, m = min(own).split(":"); ready = (int(h), int(m))         # a Channel update can set its own alert time
    if (now.hour, now.minute) >= ready and now.hour < NUDGE_FROM and state.get("wa_ready") != today:
        if not items:
            print("nothing scheduled today for the WhatsApp card")
        else:
            bad = content_ok(items)
            if bad:
                notify.send("WhatsApp card blocked", f"Today's WhatsApp post was not sent to Sahil: {bad}.")
            elif notify.send("WhatsApp Channel post ready", "Tap to copy today's post and put it on the Channel.", "NTFY_TOPIC_SAHIL", click=f"{PAGE}#d={done}"):
                state["wa_ready"] = today
    if now.hour >= NUDGE_FROM and state.get("wa_ready") == today and state.get("wa_nudged") != today:
        if done_today(today, done) is False and notify.send("WhatsApp Channel post not done", "Sahil has not marked today's WhatsApp Channel post as done."):
            state["wa_nudged"] = today
    if state: json.dump(state, open("alert_state.json", "w"), indent=1)

if __name__ == "__main__":
    try: main()
    except Exception as e: print("whatsapp card skipped:", type(e).__name__)
