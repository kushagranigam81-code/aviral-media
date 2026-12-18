"""One-off: set the Telegram channel description (owner asked 18 Dec 2026: WhatsApp 70806 66665 everywhere, calls stay 63927 71476)."""
import json, os, sys, urllib.parse, urllib.request
CHANNEL = (os.environ.get("TELEGRAM_CHANNEL") or "@aviralinfratech").strip()
DESC = ("Lucknow developer since 2014. Free plot-buying guides: papers to check, NRI process, UP-RERA updates. "
        "Plot 12, Sector H, LDA Colony, Kanpur Road. Call 63927 71476 | WhatsApp 70806 66665. "
        "Free checklist: aviralinfratech.com/kanpur-road-plot-checklist.html")
assert len(DESC) <= 255, len(DESC)
tok = os.environ.get("TELEGRAM_BOT_TOKEN")
if not tok: sys.exit("no TELEGRAM_BOT_TOKEN")
def call(m, **p):
    d = urllib.parse.urlencode(p).encode()
    try:
        return json.load(urllib.request.urlopen(f"https://api.telegram.org/bot{tok}/{m}", d, timeout=30))
    except urllib.error.HTTPError as e:
        return json.load(e)
r = call("setChatDescription", chat_id=CHANNEL, description=DESC)
print("setChatDescription:", r.get("ok"), r.get("description", ""))
c = call("getChat", chat_id=CHANNEL)
print("now:", (c.get("result") or {}).get("description"))
if not r.get("ok") and "not modified" not in r.get("description", ""): sys.exit(1)
