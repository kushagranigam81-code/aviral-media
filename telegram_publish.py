#!/usr/bin/env python3
"""Telegram channel publisher for Aviral (official Bot API, free). Runs in GitHub Actions.
Secret (env only): TELEGRAM_BOT_TOKEN. Queue: queue_telegram.json. Dry run by default (DRY_RUN=0 to publish).
Same safety gate as the other publishers: public number only, no banned words, fingerprint for pictures, a post stays on
its own day (same-day deadline 11 PM IST), and nothing is posted twice. It refuses to post unless the channel is the Aviral one.
Until the bot token is added it does nothing and does not fail the run."""
import csv, datetime as dt, hashlib, json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
API = "https://api.telegram.org/bot{tok}/{method}"
BASE = os.environ.get("MEDIA_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved_images/")
VBASE = os.environ.get("VIDEO_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved/")
LIMIT_MB = 20   # Telegram fetches a video by URL only up to 20 MB
DRY = os.environ.get("DRY_RUN", "1") != "0"
MAX_PER_RUN = int(os.environ.get("MAX_PER_RUN", "2"))
CHANNEL = (os.environ.get("TELEGRAM_CHANNEL") or "@aviralinfratech").strip()
BAD_TEXT = ["rera", "₹", "lakh", "lac ", "per sq", "discount", "offer"]
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
def die(m): print("STOP:", m); sys.exit(1)
def now_ist(): return dt.datetime.now(IST)

def ocr_image(path):
    out = subprocess.run(["tesseract", path, "-", "--psm", "6"], capture_output=True, text=True)
    if out.returncode != 0: die("tesseract missing or failed (fail closed)")
    return out.stdout.lower()

def check_item(it):
    text = it.get("text", "")
    for b in BAD_TEXT:
        if b in text.lower(): die(f"banned text '{b}' in {it['id']}")
    if it.get("cta", True) and ("63927 71476" not in text and "6392771476" not in text and "70806 66665" not in text and "7080666665" not in text):
        die(f"{it['id']} lacks the public number 63927 71476")
    if not text.strip(): die(f"{it['id']} has no text")
    if it["type"] == "text" and len(text) > 4000: die(f"{it['id']} is too long for Telegram")
    if it["type"] == "image":
        if len(text) > 1024: die(f"{it['id']}: a picture caption can be 1024 characters at most")
        p = os.path.join("approved_images", it["image"])
        if not os.path.exists(p): die(f"missing {p}")
        if not it["image"].lower().endswith((".jpg", ".jpeg", ".png")): die(f"{it['image']}: needs JPEG or PNG")
        if hashlib.sha256(open(p, "rb").read()).hexdigest() != it.get("sha256"): die(f"sha256 mismatch for {it['image']}")
        if not it.get("checked_by"): die(f"{it['id']} not marked checked_by")
        if not (os.environ.get("SKIP_OCR") == "1" and DRY):
            t = ocr_image(p).replace(" ", "")
            for b in ["rera", "₹"]:
                if b in t: die(f"banned text '{b}' read inside image {it['image']}")
    elif it["type"] == "video":
        p = os.path.join("approved", it["video"])
        if not os.path.exists(p): die(f"missing {p}")
        if not it["video"].lower().endswith(".mp4"): die(f"{it['video']}: video must be MP4")
        if os.path.getsize(p) > LIMIT_MB * 1024 * 1024: die(f"{it['video']}: larger than {LIMIT_MB} MB")
        if hashlib.sha256(open(p, "rb").read()).hexdigest() != it.get("sha256"): die(f"sha256 mismatch for {it['video']}")
        if not it.get("checked_by"): die(f"{it['id']} not marked checked_by")
        if len(it.get("text", "")) > 1024: die(f"{it['id']}: a video caption can be 1024 characters at most")
    elif it["type"] != "text": die(f"{it['id']}: type must be text, image or video")

def call(tok, method, **p):
    req = urllib.request.Request(API.format(tok=tok, method=method), urllib.parse.urlencode(p).encode(), method="POST")
    reading = method.startswith("get")
    for attempt in (1, 2, 3, 4):                       # the first try and 3 retries of a failed connection
        try: r = json.load(urllib.request.urlopen(req, timeout=60)); break
        except urllib.error.HTTPError as e: die(f"Telegram API error {e.code}: {e.read().decode()[:300].replace(tok, '***')}")
        except (urllib.error.URLError, OSError) as e:
            # a send is repeated only if the request never got through (URLError), never after a lost reply: no double post
            if attempt == 4 or not (reading or isinstance(e, urllib.error.URLError)): die(f"Telegram connection failed ({type(e).__name__})")
            print(f"Telegram connection failed, retry {attempt} of 3"); time.sleep(5 * attempt)
    if not r.get("ok"): die("Telegram refused: " + str(r)[:200].replace(tok, '***'))
    return r["result"]

def check_channel(tok):
    c = call(tok, "getChat", chat_id=CHANNEL)
    if c.get("type") != "channel" or "@" + (c.get("username") or "").lower() != CHANNEL.lower():
        die("this is not the Aviral Telegram channel (refusing to run)")
    me = call(tok, "getMe")
    m = call(tok, "getChatMember", chat_id=CHANNEL, user_id=me["id"])
    if m.get("status") != "administrator" or not m.get("can_post_messages", False):
        die("the bot is not a channel admin with permission to post")

def post(it, tok):
    if it["type"] == "text": r = call(tok, "sendMessage", chat_id=CHANNEL, text=it["text"], disable_web_page_preview="true")
    elif it["type"] == "video": r = call(tok, "sendVideo", chat_id=CHANNEL, video=VBASE + urllib.parse.quote(it["video"]), caption=it["text"], supports_streaming="true")
    else: r = call(tok, "sendPhoto", chat_id=CHANNEL, photo=BASE + urllib.parse.quote(it["image"]), caption=it["text"])
    return r["message_id"]

def main():
    q = json.load(open("queue_telegram.json")) if os.path.exists("queue_telegram.json") else []
    posted = json.load(open("posted_telegram.json")) if os.path.exists("posted_telegram.json") else {}
    tok = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not tok: print("Telegram bot token not added yet: nothing posted" if not DRY else "Telegram token not added yet: checking the queue only")
    if not DRY and not tok: return
    if not DRY and not (8 <= now_ist().hour < 23): print("outside posting window (8 AM-11 PM IST): nothing posted"); return
    if tok: check_channel(tok); print("Telegram channel and bot OK (Aviral channel)")
    done = 0; failed = 0
    for it in q:
        if it["id"] in posted: continue
        due = dt.datetime.fromisoformat(it["publish_after_ist"]).replace(tzinfo=IST) if "publish_after_ist" in it else now_ist()
        if due > now_ist(): continue
        if due.date() < now_ist().date(): continue          # its day is over: never carried to another day
        if done >= MAX_PER_RUN: print("per-run cap reached"); break
        print(("DRY-RUN " if DRY else "") + it["id"] + " -> telegram")
        check_item(it)
        if DRY: continue
        try: mid = post(it, tok)
        except (SystemExit, Exception) as e:
            print("FAILED", it["id"], type(e).__name__, str(e).replace(tok, "***")[:200]); failed += 1; continue
        posted[it["id"]] = {"id": mid, "at_ist": now_ist().isoformat(timespec="seconds")}
        json.dump(posted, open("posted_telegram.json", "w"), indent=1)
        with open("posted_log.csv", "a", newline="") as f: csv.writer(f).writerow([now_ist().date(), f"{now_ist():%H:%M}", "telegram", it["id"], mid, it.get("text", "")[:80].replace("\n", " ")])
        done += 1
    print("done", done, "dry" if DRY else "live")
    if failed: die(f"{failed} post(s) failed; they will be tried again at the next run")
if __name__ == "__main__": main()
