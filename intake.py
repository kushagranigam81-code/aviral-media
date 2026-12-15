#!/usr/bin/env python3
"""A "New post" request from Post Command Central arrives as a GitHub issue written by the repo owner.
This checks it with the same safety gate as the publishers and, if it passes, adds it to the queue.
It never posts anything itself. The issue text is only ever read as data."""
import contextlib, datetime as dt, hashlib, io, json, os, re, subprocess, urllib.request
import notify, publisher, publish_images
OWNER = "kushagranigam81-code"
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
ATTACH = re.compile(r"https://github\.com/user-attachments/(?:assets|files)/[A-Za-z0-9._/-]+")
EXTRA_BAD = re.compile(r"\brs\.?\s*\d|\binr\b|\bprice\s*:")
MAX_BYTES = 60 * 1024 * 1024

class Blocked(Exception): pass

def parse(body):
    body = (body or "").replace("\r\n", "\n")
    m = re.search(r"^--- caption ---\n(.*?)\n--- end caption ---$", body, re.S | re.M)
    if not m: raise Blocked("The caption section is missing. Please send the post again from the app.")
    head, tail = body[:m.start()], body[m.end():]
    field = lambda k: (re.search(rf"^{k}:[ \t]*(.*)$", head, re.M) or [None, ""])[1].strip().lower()
    plats = [p for p in ("fb", "ig") if p in re.split(r"[,\s]+", field("platforms"))]
    if not plats: raise Blocked("Choose Facebook, Instagram or both.")
    try: when = dt.datetime.strptime(field("when"), "%Y-%m-%d %H:%M").replace(tzinfo=IST)
    except ValueError: raise Blocked("The date and time could not be read.")
    return {"caption": m.group(1).strip(), "platforms": plats, "when": when, "test": field("test") != "no", "urls": ATTACH.findall(tail)}

def check_text(caption):
    low = caption.lower()
    for b in publisher.BAD_TEXT:
        if b in low: raise Blocked(f"The caption contains '{b}', which is not allowed (private number, RERA or price words).")
    if EXTRA_BAD.search(low): raise Blocked("The caption looks like it has a price.")
    if ("63927 71476" not in caption and "6392771476" not in caption and "70806 66665" not in caption and "7080666665" not in caption): raise Blocked("The caption must include the public number 63927 71476.")
    if len(caption) > 2200: raise Blocked("The caption is longer than Instagram allows (2200 letters).")

def check_time(when, now):
    if not (8, 30) <= (when.hour, when.minute) <= (20, 30): raise Blocked("Pick a time between 8:30 AM and 8:30 PM.")
    if when.date() < now.date(): raise Blocked("That date has already passed.")

def fetch(url):
    data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "aviral-intake"}), timeout=300).read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES: raise Blocked("The file is too large.")
    return data

def kind_of(data):
    if data[:3] == b"\xff\xd8\xff": return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n": return "png"
    if data[4:8] == b"ftyp": return "mp4"
    raise Blocked("Only a JPG or PNG photo, or an MP4 video, can be posted.")

def run_gate(fn, *args):
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out): fn(*args)
    except SystemExit:
        raise Blocked("Safety check: " + out.getvalue().replace("STOP:", "").strip()[:300])

def handle(issue, now=None, get=fetch):
    """Returns the message for the owner. Raises Blocked with the reason."""
    now = now or dt.datetime.now(IST)
    if issue["user"]["login"] != OWNER: raise Blocked("Only the owner can add posts.")
    p = parse(issue.get("body"))
    check_text(p["caption"]); check_time(p["when"], now)
    when = p["when"].strftime("%Y-%m-%dT%H:%M"); name = f"app-{p['when']:%Y-%m-%d}-{issue['number']}"
    if len(p["urls"]) > 1: raise Blocked("Attach only one photo or one video.")
    checked = "owner, sent from Post Command Central; automatic text check"
    if not p["urls"]:
        if p["platforms"] != ["fb"]: raise Blocked("Instagram needs a photo or video. Attach one, or choose Facebook only.")
        queue, path, item = "queue_posts.json", None, {"id": name, "type": "text", "platforms": ["fb"], "caption": p["caption"], "publish_after_ist": when}
        run_gate(publish_images.check_item, item)
    else:
        data = get(p["urls"][0]); ext = kind_of(data)
        folder = "approved" if ext == "mp4" else "approved_images"
        os.makedirs(folder, exist_ok=True)
        fname = f"{name}.{'jpg' if ext == 'png' else ext}"; path = os.path.join(folder, fname)
        if os.path.exists(path): raise Blocked("This post was already added.")
        if ext == "png":
            src = path + ".src.png"; open(src, "wb").write(data)
            try: subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-q:v", "2", path], check=True)
            finally: os.remove(src)
        else: open(path, "wb").write(data)
        sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
        try:
            # read the picture or the whole video and refuse private numbers, RERA and prices
            text = (publish_images.ocr_video(path) if ext == "mp4" else publish_images.ocr_image(path)).lower().replace(" ", "")
            for b in ["70806", "66665", "rera", "₹", "lakh"]:
                if b in text: raise Blocked(f"'{b}' is visible inside the {'video' if ext == 'mp4' else 'photo'}.")
            if ext == "mp4":
                queue = "queue.json"
                item = {"file": fname, "caption": p["caption"], "platforms": p["platforms"], "sha256": sha, "last_frame_checked_by": checked, "publish_after_ist": when}
                run_gate(publisher.check_item, item, path)
            else:
                queue = "queue_posts.json"
                item = {"id": name, "type": "image", "platforms": p["platforms"], "caption": p["caption"], "files": [fname], "sha256": {fname: sha}, "checked_by": checked, "publish_after_ist": when}
                run_gate(publish_images.check_item, item)
        except BaseException:
            os.remove(path); raise
    where = " and ".join(notify.NAMES[x] for x in p["platforms"])
    nice = p["when"].strftime("%d %b, %I:%M %p")
    if p["test"]:
        if path: os.remove(path)
        return f"TEST PASSED. This post would be accepted for {where} on {nice}. Nothing was saved or posted."
    q = json.load(open(queue, encoding="utf-8-sig")) if os.path.exists(queue) else []
    q.append(item)
    json.dump(q, open(queue, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    return f"ACCEPTED. It will go out on {where} on {nice} IST (within about 30 minutes of that time)."

def main():
    issue = json.load(open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8"))["issue"]
    try:
        msg = handle(issue); title = "Post accepted" if msg.startswith("ACCEPTED") else "Test passed"
    except Blocked as e:
        msg = f"BLOCKED. {e} Nothing was saved or posted."; title = "Post blocked"
    except Exception as e:
        msg = f"BLOCKED. Something went wrong while checking ({type(e).__name__}). Nothing was posted."; title = "Post blocked"
    print(msg)
    open("intake_result.txt", "w", encoding="utf-8").write(msg)
    notify.send(title, msg)

if __name__ == "__main__": main()
