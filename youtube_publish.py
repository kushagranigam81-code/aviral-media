#!/usr/bin/env python3
"""Own YouTube Shorts publisher (official YouTube Data API v3, free). Runs in GitHub Actions.
Until Google audits the API project, uploads are forced to PRIVATE by YouTube; after the audit they follow privacy_status.
Secrets (env only): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN. Queue: queue_youtube.json. DRY_RUN=1 default.
Same safety gate as the other publishers (public number only, no banned text, sha256, daytime IST, whole-video OCR)."""
import csv, re, datetime as dt, hashlib, json, os, subprocess, sys, tempfile, urllib.parse, urllib.request
DRY = os.environ.get("DRY_RUN", "1") != "0"
BAD = ["rera", "₹", "lakh", "lac ", "per sq", "discount", "offer"]
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
def die(m): print("STOP:", m); sys.exit(1)
def now(): return dt.datetime.now(IST)
def ocr(path, fps=2, spaces=False):
    d = tempfile.mkdtemp(); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", f"fps={fps},scale=720:-1", f"{d}/f%03d.png"], check=True)
    out = []
    for f in sorted(os.listdir(d)):
        r = subprocess.run(["tesseract", f"{d}/{f}", "-", "--psm", "6"], capture_output=True, text=True)
        if r.returncode != 0: die("tesseract missing (fail closed)")
        out.append(r.stdout.lower())
    if not out: die("no frames extracted (fail closed)")
    return " ".join(out) if spaces else " ".join(out).replace(" ", "")
def check(it, path):
    for t in (it["title"], it["description"]):
        for b in BAD:
            if it.get("cost_estimate_ok") and b in ("₹", "lakh"): continue   # owner-approved house-cost series (18 Dec 2026)
            if b in t.lower(): die(f"banned '{b}' in text of {it['id']}")
    if "63927 71476" not in it["description"] and "70806 66665" not in it["description"]: die("description lacks 63927 71476")
    long = it.get("kind") == "long"                  # a normal long video: no #Shorts, scanned once a second
    if not long and "#shorts" not in (it["title"] + it["description"]).lower(): die("needs #Shorts")
    if long and "#shorts" in (it["title"] + it["description"]).lower(): die("a long video must not be tagged #Shorts")
    if hashlib.sha256(open(path, "rb").read()).hexdigest() != it["sha256"]: die("sha256 mismatch")
    th = os.path.join("approved", it["thumbnail"]) if it.get("thumbnail") else None
    if th:
        if not os.path.exists(th): die(f"missing {th}")
        if hashlib.sha256(open(th, "rb").read()).hexdigest() != it.get("thumbnail_sha256"): die("thumbnail sha256 mismatch")
    if not (os.environ.get("SKIP_OCR") == "1" and DRY):
        reviewed = it.get("ocr_rera_reviewed")       # a person looked at the frames where OCR noise spelled "rera": then only the whole word counts
        t = ocr(path, 1 if long else 2, spaces=bool(reviewed))
        if th: t += ocr_image(th)
        for b in (["rera"] if it.get("cost_estimate_ok") else ["rera", "₹"]):
            hit = re.search(r"(?<![a-z])rera(?![a-z])", t) if (reviewed and b == "rera") else (b in t)
            if hit: die(f"'{b}' read inside video {it['id']}")
def ocr_image(path):
    r = subprocess.run(["tesseract", path, "-", "--psm", "6"], capture_output=True, text=True)
    if r.returncode != 0: die("tesseract missing (fail closed)")
    return r.stdout.lower().replace(" ", "")
def token():
    d = urllib.parse.urlencode({"client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"], "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"}).encode()
    return json.load(urllib.request.urlopen(urllib.request.Request("https://oauth2.googleapis.com/token", d), timeout=60))["access_token"]
def upload(it, path, tok):
    meta = {"snippet": {"title": it["title"], "description": it["description"], "tags": it.get("tags", []), "categoryId": "27" if it.get("kind") == "long" else "22",
                        "defaultLanguage": "hi", "defaultAudioLanguage": "hi"},
            "status": {"privacyStatus": "private" if it.get("publish_at") else it.get("privacy", "public"), "selfDeclaredMadeForKids": False,
                       "containsSyntheticMedia": True}}   # YouTube "altered or synthetic content" disclosure (AI voiceover / AI images)
    if it.get("publish_at"): meta["status"]["publishAt"] = it["publish_at"]
    size = os.path.getsize(path)
    r = urllib.request.Request("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", json.dumps(meta).encode(), method="POST",
        headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json", "X-Upload-Content-Length": str(size), "X-Upload-Content-Type": "video/mp4"})
    loc = urllib.request.urlopen(r, timeout=60).headers["Location"]
    put = urllib.request.Request(loc, open(path, "rb").read(), method="PUT", headers={"Content-Type": "video/mp4"})
    vid = json.load(urllib.request.urlopen(put, timeout=900))["id"]
    if it.get("thumbnail"):                       # custom thumbnail: if YouTube does not allow it yet, the video still stays up
        try:
            tp = os.path.join("approved", it["thumbnail"])
            urllib.request.urlopen(urllib.request.Request(f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}", open(tp, "rb").read(), method="POST",
                headers={"Authorization": "Bearer " + tok, "Content-Type": "image/jpeg"}), timeout=120); print("thumbnail set")
        except Exception as e: print("thumbnail not set (video is up):", type(e).__name__, str(e)[:120])
    if it.get("playlist"):                        # add to a playlist (found or made by title); the video stays up if this fails
        try: add_to_playlist(vid, it["playlist"], tok); print("added to playlist", it["playlist"])
        except Exception as e: print("playlist not set (video is up):", type(e).__name__, str(e)[:160])
    return vid
def yt(method, path, tok, body=None, **q):
    url = "https://www.googleapis.com/youtube/v3/" + path + "?" + urllib.parse.urlencode(q)
    r = urllib.request.Request(url, json.dumps(body).encode() if body else None, method=method, headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=60))
def add_to_playlist(vid, title, tok):
    pid = next((p["id"] for p in yt("GET", "playlists", tok, part="snippet", mine="true", maxResults=50).get("items", []) if p["snippet"]["title"] == title), None)
    if not pid:
        pid = yt("POST", "playlists", tok, {"snippet": {"title": title, "defaultLanguage": "hi"}, "status": {"privacyStatus": "public"}}, part="snippet,status")["id"]
    yt("POST", "playlistItems", tok, {"snippet": {"playlistId": pid, "resourceId": {"kind": "youtube#video", "videoId": vid}}}, part="snippet")
def main():
    q = json.load(open("queue_youtube.json")) if os.path.exists("queue_youtube.json") else []
    posted = json.load(open("posted_youtube.json")) if os.path.exists("posted_youtube.json") else {}
    if not DRY and not (8 <= now().hour < 23): print("outside posting window (8 AM-11 PM IST): nothing uploaded"); return
    tok = None; done = 0; failed = []
    if DRY and os.environ.get("YT_REFRESH_TOKEN"):    # test runs prove the keys work; the key is never printed
        token(); print("YouTube sign-in OK")
    for it in q:
        if it["id"] in posted: continue
        due = dt.datetime.fromisoformat(it["upload_after_ist"]).replace(tzinfo=IST) if "upload_after_ist" in it else now()
        if due > now() or done >= 1: continue         # max 1 upload per run (quota discipline)
        if due.date() < now().date() and not it.get("publish_at"): continue      # its day is over: never carried to another day
        path = os.path.join("approved", it["file"])
        try: check(it, path)
        except SystemExit:                            # one failed safety check skips only that item; the rest still go out
            failed.append(it["id"]); print("SKIPPED (failed safety check):", it["id"]); continue
        print(("DRY-RUN " if DRY else "") + "upload", it["id"])
        if DRY: continue
        tok = tok or token(); vid = upload(it, path, tok)
        posted[it["id"]] = {"video_id": vid, "at_ist": now().isoformat(timespec="seconds")}
        json.dump(posted, open("posted_youtube.json", "w"), indent=1)
        with open("posted_log.csv", "a", newline="") as f: csv.writer(f).writerow([now().date(), f"{now():%H:%M}", "yt", it["id"], vid, it["title"][:80]])
        done += 1
    print("done", done)
    if failed: die(f"{len(failed)} item(s) failed the safety check and were skipped: {', '.join(failed)}")
if __name__ == "__main__": main()
