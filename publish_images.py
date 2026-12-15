#!/usr/bin/env python3
"""Stage 2: image, carousel and text posts for the Aviral Facebook Page and Aviral Instagram (official Meta Graph API).
Separate from the reel publisher so it cannot disturb it. Same safety rules. Dry run by default (DRY_RUN=0 to publish).
Queue: queue_posts.json. Images live in approved_images/ and are served from GitHub Pages."""
import csv, datetime as dt, hashlib, json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request
V = "https://graph.facebook.com/v21.0"
BASE = os.environ.get("MEDIA_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved_images/")
DRY = os.environ.get("DRY_RUN", "1") != "0"
MAX_PER_RUN = int(os.environ.get("MAX_PER_RUN", "2"))
IG_ID_OK, PAGE_ID_OK = "17841472215305990", "1408297795709670"
BAD_TEXT = ["rera", "₹", "lakh", "lac ", "per sq", "discount", "offer"]
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
def die(m): print("STOP:", m); sys.exit(1)
def now_ist(): return dt.datetime.now(IST)

def ocr_image(path):
    out = subprocess.run(["tesseract", path, "-", "--psm", "6"], capture_output=True, text=True)
    if out.returncode != 0: die("tesseract missing or failed (fail closed)")
    return out.stdout.lower()

def ocr_video(path):
    d = tempfile.mkdtemp()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", "fps=2,scale=720:-1", f"{d}/f%03d.png"], check=True)
    frames = sorted(x for x in os.listdir(d) if x.endswith(".png"))
    if not frames: die("no frames extracted (fail closed)")
    return " ".join(ocr_image(f"{d}/{x}") for x in frames)

def is_video(f): return f.lower().endswith((".mp4", ".mov"))

def check_item(it):
    caps = [it.get("caption", "")] + list(it.get("per_platform_caption", {}).values())
    for c in caps:
        for b in BAD_TEXT:
            if b in c.lower(): die(f"banned text '{b}' in caption of {it['id']}")
        if ("63927 71476" not in c and "6392771476" not in c and "70806 66665" not in c and "7080666665" not in c): die(f"a caption of {it['id']} lacks the public number 63927 71476")
    for f in it.get("files", []):
        p = os.path.join("approved" if is_video(f) else "approved_images", f)
        if not os.path.exists(p): die(f"missing {p}")
        if hashlib.sha256(open(p, "rb").read()).hexdigest() != it.get("sha256", {}).get(f): die(f"sha256 mismatch for {f}")
        if "ig" in it["platforms"] and not is_video(f) and not f.lower().endswith((".jpg", ".jpeg")): die(f"{f}: Instagram needs JPEG")
        if os.environ.get("SKIP_OCR") == "1" and DRY: continue
        t = (ocr_video(p) if is_video(f) else ocr_image(p)).replace(" ", "")
        for b in ["70806", "66665", "rera", "₹"]:
            if b in t: die(f"banned text '{b}' read inside image {f}")
    if it["type"] != "text" and not it.get("checked_by"): die(f"{it['id']} not marked checked_by")

def api(method, endpoint, tok, **p):
    p["access_token"] = tok; data = urllib.parse.urlencode(p)
    req = urllib.request.Request(endpoint, data.encode(), method="POST") if method == "POST" else urllib.request.Request(endpoint + "?" + data)
    try: return json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as e: die(f"Meta API error {e.code}: {e.read().decode()[:300].replace(tok, '***')}")

VIDEO_BASE = os.environ.get("VIDEO_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved/")

def url_of(f): return (VIDEO_BASE if is_video(f) else BASE) + urllib.parse.quote(f)

def fb_post(it, cap, tok, page):
    # Posting to a Page needs that Page's own token; fetch it with the system-user token. Never printed or saved.
    tok = api("GET", f"{V}/{page}", tok, fields="access_token").get("access_token") or die("could not get a Page token")
    t, files = it["type"], it.get("files", [])
    if t == "story_image":
        pid = api("POST", f"{V}/{page}/photos", tok, url=url_of(files[0]), published="false")["id"]
        return api("POST", f"{V}/{page}/photo_stories", tok, photo_id=pid)["post_id"]
    if t == "story_video":
        st = api("POST", f"{V}/{page}/video_stories", tok, upload_phase="start")
        r = urllib.request.Request(st["upload_url"], method="POST", headers={"Authorization": "OAuth " + tok, "file_url": url_of(files[0])})
        urllib.request.urlopen(r, timeout=300).read()
        return api("POST", f"{V}/{page}/video_stories", tok, upload_phase="finish", video_id=st["video_id"])["post_id"]
    if t == "text": return api("POST", f"{V}/{page}/feed", tok, message=cap)["id"]
    if t == "image": return api("POST", f"{V}/{page}/photos", tok, url=url_of(files[0]), caption=cap, published="true")["post_id"]
    ids = [api("POST", f"{V}/{page}/photos", tok, url=url_of(f), published="false")["id"] for f in files]
    p = {"message": cap}
    for i, pid in enumerate(ids): p[f"attached_media[{i}]"] = json.dumps({"media_fbid": pid})
    return api("POST", f"{V}/{page}/feed", tok, **p)["id"]

def wait(c, tok):
    for _ in range(30):
        s = api("GET", f"{V}/{c}", tok, fields="status_code")["status_code"]
        if s == "FINISHED": return
        if s in ("ERROR", "EXPIRED"): die("IG container " + s)
        time.sleep(5)
    die("IG container timeout")

def ig_post(it, cap, tok, ig):
    files = it["files"]
    if it["type"] == "story_image":
        c = api("POST", f"{V}/{ig}/media", tok, media_type="STORIES", image_url=url_of(files[0]))["id"]
    elif it["type"] == "story_video":
        c = api("POST", f"{V}/{ig}/media", tok, media_type="STORIES", video_url=url_of(files[0]))["id"]
    elif it["type"] == "image":
        c = api("POST", f"{V}/{ig}/media", tok, image_url=url_of(files[0]), caption=cap)["id"]
    else:
        kids = [api("POST", f"{V}/{ig}/media", tok, image_url=url_of(f), is_carousel_item="true", **({"alt_text": it["alt_text"][i]} if it.get("alt_text") and i < len(it["alt_text"]) else {}))["id"] for i, f in enumerate(files)]
        c = api("POST", f"{V}/{ig}/media", tok, media_type="CAROUSEL", children=",".join(kids), caption=cap)["id"]
    wait(c, tok)
    return api("POST", f"{V}/{ig}/media_publish", tok, creation_id=c)["id"]

def main():
    q = json.load(open("queue_posts.json")) if os.path.exists("queue_posts.json") else []
    posted = json.load(open("posted_posts.json")) if os.path.exists("posted_posts.json") else {}
    tok = os.environ.get("META_TOKEN"); ig = os.environ.get("IG_ID", IG_ID_OK); page = os.environ.get("PAGE_ID", PAGE_ID_OK)
    if ig != IG_ID_OK: die("IG_ID is not the Aviral Instagram account")
    if page != PAGE_ID_OK: die("PAGE_ID is not the Aviral Facebook Page")
    if not DRY and not tok: die("META_TOKEN missing")
    if not DRY and not (8 <= now_ist().hour < 23): print("outside posting window (8 AM-11 PM IST): nothing posted"); return
    done = 0
    for it in q:
        due = dt.datetime.fromisoformat(it["publish_after_ist"]).replace(tzinfo=IST) if "publish_after_ist" in it else now_ist()
        if due > now_ist(): continue
        if due.date() < now_ist().date(): continue      # its day is over: never carried to another day
        for plat in it["platforms"]:
            if plat not in ("ig", "fb"): continue
            if f"{it['id']}:{plat}" in posted: continue
            if plat == "ig" and it["type"] == "text": continue     # IG has no text-only posts
            if it["type"].startswith("story") and it.get("caption") is None: it["caption"] = "WhatsApp +91 63927 71476"   # stories take no caption; keeps the gate uniform
            if done >= MAX_PER_RUN: print("per-run cap reached"); break
            print(f"{'DRY-RUN ' if DRY else ''}{it['id']} ({it['type']}) -> {plat}")
            check_item(it)
            if DRY: continue
            cap = it.get("per_platform_caption", {}).get(plat, it["caption"])
            pid = fb_post(it, cap, tok, page) if plat == "fb" else ig_post(it, cap, tok, ig)
            posted[f"{it['id']}:{plat}"] = {"id": pid, "at_ist": now_ist().isoformat(timespec="seconds")}
            json.dump(posted, open("posted_posts.json", "w"), indent=1)
            with open("posted_log.csv", "a", newline="") as f: csv.writer(f).writerow([now_ist().date(), f"{now_ist():%H:%M}", plat, it["id"], pid, cap[:80].replace("\n", " ")])
            done += 1
    print("done", done, "dry" if DRY else "live")
if __name__ == "__main__": main()
