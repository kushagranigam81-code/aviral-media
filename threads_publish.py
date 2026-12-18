#!/usr/bin/env python3
"""Threads publisher for the Aviral account (official Threads API, free). Runs in GitHub Actions.
Secret (env only): THREADS_TOKEN. Queue: queue_threads.json. Dry run by default (DRY_RUN=0 to publish).
Same safety gate as the other publishers: public number only, no banned words, fingerprint for pictures, daytime IST,
a post stays on its own day, and nothing is posted twice. It refuses to post unless the token belongs to the Aviral account."""
import csv, datetime as dt, hashlib, json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
G = "https://graph.threads.net/v1.0"
BASE = os.environ.get("MEDIA_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved_images/")
VBASE = os.environ.get("VIDEO_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved/")
LIMIT_MB = 1000   # Threads allows videos up to 1 GB
DRY = os.environ.get("DRY_RUN", "1") != "0"
MAX_PER_RUN = int(os.environ.get("MAX_PER_RUN", "2"))
USERNAME_OK = (os.environ.get("THREADS_USERNAME") or "aviral.infratech").strip().lstrip("@").lower()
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
    if not text.strip() and it["type"] == "text": die(f"{it['id']} has no text")
    if len(text) > 500: die(f"{it['id']} is longer than the 500 characters Threads allows")
    if it["type"] == "image":
        p = os.path.join("approved_images", it["image"])
        if not os.path.exists(p): die(f"missing {p}")
        if not it["image"].lower().endswith((".jpg", ".jpeg", ".png")): die(f"{it['image']}: Threads needs JPEG or PNG")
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
    elif it["type"] != "text": die(f"{it['id']}: type must be text, image or video")

def api(method, path, tok, **p):
    p["access_token"] = tok; data = urllib.parse.urlencode(p)
    url = f"{G}/{path}"
    req = urllib.request.Request(url, data.encode(), method="POST") if method == "POST" else urllib.request.Request(url + "?" + data)
    try: return json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as e: die(f"Threads API error {e.code}: {e.read().decode()[:300].replace(tok, '***')}")

def whoami(tok):
    me = api("GET", "me", tok, fields="id,username")
    if (me.get("username") or "").lower() != USERNAME_OK:
        die("this token is not the Aviral Threads account (refusing to run)")
    return me["id"]

def post(it, uid, tok):
    if it["type"] == "text": p = {"media_type": "TEXT", "text": it.get("text", "")}
    elif it["type"] == "video": p = {"media_type": "VIDEO", "video_url": VBASE + urllib.parse.quote(it["video"]), "text": it.get("text", "")}
    else: p = {"media_type": "IMAGE", "image_url": BASE + urllib.parse.quote(it["image"]), "text": it.get("text", "")}
    c = api("POST", f"{uid}/threads", tok, **p)["id"]
    for _ in range(60 if it["type"] == "video" else 30):   # a video can take a few minutes to process
        s = api("GET", c, tok, fields="status").get("status", "FINISHED")
        if s == "FINISHED": break
        if s in ("ERROR", "EXPIRED"): die("Threads container " + s)
        time.sleep(5)
    else: die("Threads container timeout")
    return api("POST", f"{uid}/threads_publish", tok, creation_id=c)["id"]

def main():
    q = json.load(open("queue_threads.json")) if os.path.exists("queue_threads.json") else []
    posted = json.load(open("posted_threads.json")) if os.path.exists("posted_threads.json") else {}
    tok = os.environ.get("THREADS_TOKEN", "").strip()
    if not DRY and not tok: die("THREADS_TOKEN secret missing")
    override = os.environ.get("OWNER_OVERRIDE_TIME_WINDOW", "0") == "1"   # one manual run, set by the owner's own instruction; content checks still apply
    if override and not DRY: print(f"OWNER OVERRIDE: daytime window skipped for this manual run at {now_ist():%H:%M} IST")
    elif not DRY and not (8 <= now_ist().hour < 23): print("outside posting window (8 AM-11 PM IST): nothing posted"); return
    uid = None
    if tok: uid = whoami(tok); print("Threads sign-in OK (Aviral account)")
    elif DRY: print("Threads key not added yet: checking the queue only")
    done = 0; failed = 0
    for it in q:
        if it["id"] in posted: continue
        due = dt.datetime.fromisoformat(it["publish_after_ist"]).replace(tzinfo=IST) if "publish_after_ist" in it else now_ist()
        if due > now_ist(): continue
        if due.date() < now_ist().date(): continue          # its day is over: never carried to another day
        if done >= MAX_PER_RUN: print("per-run cap reached"); break
        print(("DRY-RUN " if DRY else "") + it["id"] + " -> threads")
        check_item(it)
        if DRY: continue
        try: pid = post(it, uid, tok)
        except (SystemExit, Exception) as e:
            print("FAILED", it["id"], type(e).__name__, str(e).replace(tok, "***")[:200]); failed += 1; continue
        posted[it["id"]] = {"id": pid, "at_ist": now_ist().isoformat(timespec="seconds")}
        json.dump(posted, open("posted_threads.json", "w"), indent=1)
        with open("posted_log.csv", "a", newline="") as f: csv.writer(f).writerow([now_ist().date(), f"{now_ist():%H:%M}", "threads", it["id"], pid, it.get("text", "")[:80].replace("\n", " ")])
        done += 1
    print("done", done, "dry" if DRY else "live")
    if failed: die(f"{failed} post(s) failed; they will be tried again at the next run")
if __name__ == "__main__": main()
