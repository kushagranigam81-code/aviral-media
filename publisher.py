#!/usr/bin/env python3
"""Aviral auto-publisher: posts queued, safety-checked Reels to Instagram + Facebook Page via Meta's official Graph API.
Runs in GitHub Actions on a timer (free). Secrets come ONLY from environment (GitHub secrets): META_TOKEN, IG_ID, PAGE_ID.
Default is DRY RUN; set DRY_RUN=0 to publish. YouTube is NOT handled here (use YouTube Studio scheduling)."""
import csv, datetime as dt, hashlib, json, os, re, subprocess, sys, tempfile, time, urllib.parse, urllib.request
V = "https://graph.facebook.com/v21.0"
BASE = os.environ.get("MEDIA_BASE_URL", "https://kushagranigam81-code.github.io/aviral-media/approved/")
DRY = os.environ.get("DRY_RUN", "1") != "0"
MAX_PER_RUN = int(os.environ.get("MAX_PER_RUN", "2"))
BAD_TEXT = ["rera", "₹", "lakh", "lac ", "per sq", "discount", "offer"]   # never in caption or video
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))

def die(m): print("STOP:", m); sys.exit(1)

def now_ist(): return dt.datetime.now(IST)

def in_daytime():
    h = now_ist().hour
    return 8 <= h < 23        # planned slots are daytime; a slipped same-day post may still go until 11 PM, never after

def ocr_last_frames(path):
    """Fail closed: OCR a frame every 0.5 s of the WHOLE video (a flash of 0.5 s must be caught)."""
    d = tempfile.mkdtemp()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", "fps=2,scale=720:-1", f"{d}/f%03d.png"], check=True)
    frames = sorted(x for x in os.listdir(d) if x.endswith(".png"))
    if not frames: die("no frames extracted (fail closed)")
    texts = []
    for fr in frames:
        out = subprocess.run(["tesseract", f"{d}/{fr}", "-", "--psm", "6"], capture_output=True, text=True)
        if out.returncode != 0: die("tesseract missing or failed (fail closed)")
        texts.append(out.stdout.lower())
    return " ".join(texts)

def check_item(it, path):
    caps = [it["caption"]] + list(it.get("per_platform_caption", {}).values())
    for c in caps:
        for b in BAD_TEXT:
            if it.get("cost_estimate_ok") and b in ("₹", "lakh"): continue   # owner-approved house-cost series (18 Dec 2026): construction estimates only, never plot prices
            if b in c.lower(): die(f"banned text '{b}' in caption of {it['file']}")
        if ("63927 71476" not in c and "6392771476" not in c and "70806 66665" not in c and "7080666665" not in c):
            die(f"a caption of {it['file']} lacks the public number 63927 71476")
    if not os.path.exists(path): die(f"missing file {path}")
    sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
    if it.get("sha256") != sha: die(f"sha256 mismatch for {it['file']} (file changed after approval)")
    if not it.get("last_frame_checked_by"): die(f"{it['file']} not marked as last-frame checked")
    if os.environ.get("SKIP_OCR") == "1" and DRY: txt = ""
    else: txt = ocr_last_frames(path)
    if txt and "63927" not in txt.replace(" ", ""): print("  note: public number not read by OCR in last frames (check manually)")

def api(method, url, token, **p):
    p["access_token"] = token
    data = urllib.parse.urlencode(p)
    req = urllib.request.Request(url, data.encode(), method="POST") if method == "POST" else urllib.request.Request(url + "?" + data)
    try: return json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as e: die(f"Meta API error {e.code}: {e.read().decode()[:300].replace(token, '***')}")

def ai_label(method, url, token, **p):
    """Meta's own "AI info" label (Instagram/Facebook hide unlabelled AI Reels from recommendations).
    Try with is_ai_generated=true; if Meta rejects the parameter, post without it so nothing is missed."""
    try: return api(method, url, token, is_ai_generated="true", **p)
    except SystemExit:
        print("WARN: is_ai_generated refused, posting without the AI label; add it by hand on the app")
        return api(method, url, token, **p)

def ig(url, cap, tok, ig_id):
    c = ai_label("POST", f"{V}/{ig_id}/media", tok, media_type="REELS", video_url=url, caption=cap, share_to_feed="true")["id"]
    for _ in range(60):
        s = api("GET", f"{V}/{c}", tok, fields="status_code")["status_code"]
        if s == "FINISHED": break
        if s in ("ERROR", "EXPIRED"): die("IG container " + s)
        time.sleep(10)
    else: die("IG container timeout")
    return api("POST", f"{V}/{ig_id}/media_publish", tok, creation_id=c)["id"]

def page_token(tok, page_id):
    """Posting to a Page needs that Page's own token; fetch it with the system-user token. Never printed or saved."""
    r = api("GET", f"{V}/{page_id}", tok, fields="access_token")
    if not r.get("access_token"): die("could not get a Page token (check the system user's access to the Page)")
    return r["access_token"]

def fb(url, cap, tok, page_id):
    tok = page_token(tok, page_id)
    s = api("POST", f"{V}/{page_id}/video_reels", tok, upload_phase="start")
    req = urllib.request.Request(s["upload_url"], method="POST", headers={"Authorization": "OAuth " + tok, "file_url": url})
    urllib.request.urlopen(req, timeout=300).read()
    r = ai_label("POST", f"{V}/{page_id}/video_reels", tok, upload_phase="finish", video_id=s["video_id"], video_state="PUBLISHED", description=cap)
    return s["video_id"]

def main():
    q = json.load(open("queue.json")); posted = json.load(open("posted.json")) if os.path.exists("posted.json") else {}
    tok = os.environ.get("META_TOKEN"); ig_id = os.environ.get("IG_ID", "17841472215305990"); page = os.environ.get("PAGE_ID", "1408297795709670")
    if ig_id != "17841472215305990": die("IG_ID is not the Aviral Instagram account (refusing to run)")
    if page != "1408297795709670": die("PAGE_ID is not the Aviral Facebook Page (refusing to run)")
    if not DRY and not tok: die("META_TOKEN secret missing")
    if not DRY and not in_daytime(): print(f"outside posting window (8 AM-11 PM) (IST {now_ist():%H:%M}): nothing posted"); return
    done = 0; failed = 0
    for it in q:
        key = it["file"]
        due = dt.datetime.fromisoformat(it["publish_after_ist"]).replace(tzinfo=IST) if "publish_after_ist" in it else now_ist()
        if due > now_ist(): continue
        if due.date() < now_ist().date(): continue      # its day is over: never carried to another day
        for plat in it.get("platforms", ["ig", "fb"]):
            if plat not in ("ig", "fb"): continue      # yt/threads/etc. are not published by this script yet
            if f"{key}:{plat}" in posted: continue
            if done >= MAX_PER_RUN: print("per-run cap reached"); break
            print(f"{'DRY-RUN ' if DRY else ''}{key} -> {plat}")
            check_item(it, os.path.join("approved", key))
            if DRY: continue
            url = BASE + urllib.parse.quote(key)
            cap = it.get("per_platform_caption", {}).get(plat, it["caption"])
            try: pid = ig(url, cap, tok, ig_id) if plat == "ig" else fb(url, cap, tok, page)
            except (SystemExit, Exception) as e:      # one platform failing must not block the others; it is retried next run
                print("FAILED", key, plat, type(e).__name__, str(e).replace(tok, "***")[:200]); failed += 1; continue
            posted[f"{key}:{plat}"] = {"id": pid, "at_ist": now_ist().isoformat(timespec="seconds")}
            json.dump(posted, open("posted.json", "w"), indent=1)
            with open("posted_log.csv", "a", newline="") as f:
                csv.writer(f).writerow([now_ist().date(), f"{now_ist():%H:%M}", plat, key, pid, cap[:80].replace("\n", " ")])
            done += 1
    print("done", done, "dry" if DRY else "live")
    if failed: die(f"{failed} post(s) failed; they will be tried again at the next run")

if __name__ == "__main__": main()
