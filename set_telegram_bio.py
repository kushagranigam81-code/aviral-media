"""One-off (18 Dec 2026, owner: WhatsApp 70806 66665 everywhere, calls stay 63927 71476).
Edits the channel posts already sent so they match the corrected queue text (queue_telegram.json)."""
import json, os, sys, urllib.parse, urllib.request
CHANNEL = (os.environ.get("TELEGRAM_CHANNEL") or "@aviralinfratech").strip()
tok = os.environ.get("TELEGRAM_BOT_TOKEN")
if not tok: sys.exit("no TELEGRAM_BOT_TOKEN")
def call(m, **p):
    d = urllib.parse.urlencode(p).encode()
    try: return json.load(urllib.request.urlopen(f"https://api.telegram.org/bot{tok}/{m}", d, timeout=30))
    except urllib.error.HTTPError as e: return json.load(e)
q = json.load(open("queue_telegram.json", encoding="utf-8"))
items = q if isinstance(q, list) else next(v for v in q.values() if isinstance(v, list))
posted = json.load(open("posted_telegram.json"))
bad = 0
for it in items:
    p = posted.get(it["id"])
    if not p or it.get("type") != "text" or "70806" not in it.get("text", ""): continue
    r = call("editMessageText", chat_id=CHANNEL, message_id=p["id"], text=it["text"], disable_web_page_preview="true")
    ok = r.get("ok") or "not modified" in r.get("description", "")
    print(it["id"], p["id"], "ok" if ok else r.get("description"))
    bad += not ok
sys.exit(1 if bad else 0)
