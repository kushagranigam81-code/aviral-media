#!/usr/bin/env python3
"""End-to-end self test. Posts NOTHING: all network calls are blocked or faked, and no secrets are given to it."""
import contextlib, datetime as dt, hashlib, io, json, os, re, shutil, subprocess, sys, tempfile, urllib.request
ROOT = os.getcwd(); sys.path.insert(0, ROOT)
import publisher as P, publish_images as I, youtube_publish as Y

def no_network(*a, **k): raise RuntimeError("network blocked in self test")
urllib.request.urlopen = no_network
R = []
def rec(ok, name, note=""):
    R.append(ok); print(("PASS " if ok else "FAIL ") + name + (("  [" + note + "]") if note else ""), flush=True)
def run(fn):
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf): fn()
        return None, buf.getvalue()
    except SystemExit as e: return e.code, buf.getvalue()
    except Exception as e: return "error " + type(e).__name__ + ": " + str(e)[:200], buf.getvalue()
def sha(p): return hashlib.sha256(open(p, "rb").read()).hexdigest()
def at(d, h, m=0): return lambda: dt.datetime(2026, 12, d, h, m, tzinfo=P.IST)

print("== 1. Reel queue ==")
q = json.load(open("queue.json")); posted = json.load(open("posted.json"))
keys = [f"{i['file']}:{p}" for i in q for p in i["platforms"]]
rec(len(keys) == len(set(keys)), "no reel is queued twice for the same platform")
files = sorted({i["file"] for i in q})
hashes = [sha("approved/" + f) for f in files if os.path.exists("approved/" + f)]
rec(len(hashes) == len(set(hashes)), "no two reel files are identical", f"{len(files)} files")
ocr = {}
for it in q:
    f = it["file"]; path = "approved/" + f
    pend = [p for p in it["platforms"] if f"{f}:{p}" not in posted]
    if not pend: print("     already posted:", f); continue
    problems = []
    if not set(it["platforms"]) <= {"fb", "ig"}: problems.append("bad platform")
    if not os.path.exists(path): rec(False, f, "file missing"); continue
    if sha(path) != it.get("sha256"): problems.append("fingerprint mismatch")
    when = it.get("publish_after_ist", "")
    if not ("2026-12-11" <= when[:10] <= "2026-12-20"): problems.append("date outside 11-20 Dec: " + when)
    for c in [it["caption"]] + list(it.get("per_platform_caption", {}).values()):
        for b in P.BAD_TEXT:
            if b in c.lower(): problems.append("banned in caption: " + b)
        if "63927 71476" not in c and "6392771476" not in c: problems.append("caption lacks public number")
    if f not in ocr:
        code, _ = run(lambda: ocr.__setitem__(f, P.ocr_last_frames(path)))
        if code is not None: rec(False, f, f"could not read video: {code}"); continue
    t = ocr[f].replace(" ", "")
    for b in ["70806", "66665", "rera", "₹", "lakh", "persq", "discount"]:
        if b in t: problems.append("read inside video: " + b)
    if re.search(r"(rs\.|inr)\d{2,}", t): problems.append("price read inside video")
    if "63927" not in t or "71476" not in t: problems.append("public number 63927 71476 not read in video")
    rec(not problems, f"{when} {f} -> {','.join(pend)}", "; ".join(problems))
pending = [(i.get("publish_after_ist", "")[:10], p) for i in q for p in i["platforms"] if f"{i['file']}:{p}" not in posted]
for plat, name in (("fb", "Facebook"), ("ig", "Instagram")):
    counts = {d: sum(1 for x in pending if x == (f"2026-12-{d}", plat)) for d in range(11, 21)}
    bad = [f"{d} Dec has {n}" for d, n in counts.items() if n != 1]
    rec(not bad, f"{name}: exactly one reel every day 11-20 Dec", "; ".join(bad))

print("== 2. Timer, retry and safety behaviour (fake posting) ==")
work = tempfile.mkdtemp()
shutil.copytree("approved", work + "/approved"); shutil.copy("queue.json", work); shutil.copy("posted.json", work)
os.chdir(work); os.environ["META_TOKEN"] = "fake-not-real"
real_ocr, real_ig, real_fb, real_now = P.ocr_last_frames, P.ig, P.fb, P.now_ist
P.ocr_last_frames = lambda path: "6392771476"
sent = []
def ok_ig(url, *a): sent.append("ig " + url.rsplit("/", 1)[1]); return "fake-ig"
def ok_fb(url, *a): sent.append("fb " + url.rsplit("/", 1)[1]); return "fake-fb"
P.ig, P.fb, P.DRY = ok_ig, ok_fb, False
P.now_ist = at(11, 11, 0); sent.clear(); code, _ = run(P.main)
rec(code is None and not sent, "before the 12:00 slot nothing is posted", str(sent or ""))
P.now_ist = at(11, 18, 0); sent.clear(); code, _ = run(P.main)
rec(code is None and len(sent) == 2, "a slipped 12:00 slot is posted by a later run the same day", ", ".join(sent))
sent.clear(); code, _ = run(P.main)
rec(code is None and not sent, "the next run does not post the same reel again", str(sent or ""))
P.now_ist = at(12, 23, 0); sent.clear(); code, out = run(P.main)
rec(code == 1 and not sent and "daytime" in out, "late night (11 PM) is refused")
def broken_ig(*a): P.die("pretend Instagram is down")
P.ig = broken_ig; P.now_ist = at(12, 13, 0); sent.clear(); code, _ = run(P.main)
rec(any(s.startswith("fb stamp") for s in sent), "if Instagram fails, the Facebook post still goes out", f"sent: {sent or 'nothing'}")
rec(code not in (None, 0), "a failed post marks the run as failed (so it is visible)")
P.ig = ok_ig; P.now_ist = at(12, 14, 0); sent.clear(); code, _ = run(P.main)
rec(any(s.startswith("ig stamp") for s in sent), "the failed Instagram post is retried at the next run", ", ".join(sent))
os.environ["IG_ID"] = "123"; code, out = run(P.main); del os.environ["IG_ID"]
rec(code == 1 and "refusing" in out, "any other Instagram account is refused")
P.ocr_last_frames, P.ig, P.fb, P.now_ist, P.DRY = real_ocr, real_ig, real_fb, real_now, True

print("== 3. Photo, carousel, text and story posts (dry run) ==")
os.chdir(tempfile.mkdtemp()); os.mkdir("approved"); os.mkdir("approved_images")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
def ff(*a): subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)
ff("-i", ROOT + "/approved_images/pin-1-five-documents-plot-lucknow-onyx.png", "approved_images/a.jpg")
ff("-i", ROOT + "/approved_images/pin-2-khatauni-vs-khasra-lucknow-green.png", "approved_images/b.jpg")
ff("-f", "lavfi", "-i", "color=c=white:s=1080x1080", "-frames:v", "1", "-vf", f"drawtext=fontfile={FONT}:text='Call 70806 66665':fontsize=100:x=60:y=480:fontcolor=black", "approved_images/bad.jpg")
reel = "2026-12-13-dhara80-reel.mp4"
shutil.copy(ROOT + "/approved/" + reel, "approved/" + reel)
def item(i, t, fs=(), plats=("fb", "ig"), cap="Plot ke kagaz check karein. WhatsApp +91 63927 71476"):
    d = {"id": i, "type": t, "platforms": list(plats), "caption": cap, "files": list(fs), "checked_by": "selftest",
         "sha256": {f: sha(("approved/" if I.is_video(f) else "approved_images/") + f) for f in fs}}
    if t.startswith("story"): del d["caption"]
    return d
items = [item("t-image", "image", ["a.jpg"]), item("t-carousel", "carousel", ["a.jpg", "b.jpg"]), item("t-text", "text"),
         item("t-story-image", "story_image", ["a.jpg"]), item("t-story-video", "story_video", [reel])]
json.dump(items, open("queue_posts.json", "w"))
I.DRY = True; code, out = run(I.main)
for i, t, plats in [("t-image", "image", 2), ("t-carousel", "carousel", 2), ("t-text", "text (Facebook only)", 1), ("t-story-image", "photo story", 2), ("t-story-video", "video story", 2)]:
    n = out.count("DRY-RUN " + i + " ")
    rec(code is None and n == plats, t + " passes the dry run", "" if code is None else (out.strip().splitlines() or [str(code)])[-1])
def blocked(name, it):
    code, out = run(lambda: I.check_item(it))
    rec(code == 1, name + " is blocked", (out.strip().splitlines() or ["not blocked"])[-1][:90])
blocked("caption with the private number", item("g1", "image", ["a.jpg"], cap="Call 70806 66665 / 63927 71476"))
blocked("caption with a price", item("g2", "image", ["a.jpg"], cap="Plot 15 lakh. 63927 71476"))
blocked("caption without 63927 71476", item("g3", "image", ["a.jpg"], cap="Plot ke kagaz"))
blocked("picture showing the private number", item("g4", "image", ["bad.jpg"]))
x = item("g5", "image", ["a.jpg"]); x["sha256"]["a.jpg"] = "0" * 64
blocked("a file changed after approval", x)
x = item("g6", "image", ["a.jpg"]); del x["checked_by"]
blocked("an item nobody checked", x)

print("== 4. YouTube (dry run, fake upload) ==")
yt = {"id": "yt1", "file": reel, "title": "Dhara 80 kya hai #Shorts", "description": "WhatsApp +91 63927 71476 #Shorts", "sha256": sha("approved/" + reel)}
code, out = run(lambda: Y.check(yt, "approved/" + reel))
rec(code is None, "a correct Short passes the checks (including reading the video)", "" if code is None else out.strip()[-90:])
bad = dict(yt, title="Dhara 80", description="WhatsApp +91 63927 71476")
code, _ = run(lambda: Y.check(bad, "approved/" + reel)); rec(code == 1, "a Short without #Shorts is blocked")
metas = []
class Resp(io.BytesIO): headers = {"Location": "https://example.invalid/upload"}
def fake_open(req, timeout=0):
    if req.get_method() == "POST": metas.append(json.loads(req.data)); return Resp(b"")
    return Resp(b'{"id":"fakevideo"}')
urllib.request.urlopen = fake_open
Y.upload(dict(yt, publish_at="2026-12-20T07:00:00Z"), "approved/" + reel, "fake")
Y.upload(yt, "approved/" + reel, "fake")
urllib.request.urlopen = no_network
rec(metas[0]["status"]["privacyStatus"] == "private" and metas[0]["status"]["publishAt"] == "2026-12-20T07:00:00Z", "a scheduled Short is sent as private with its release time")
rec(metas[1]["status"]["privacyStatus"] == "public" and "publishAt" not in metas[1]["status"], "an unscheduled Short is sent as public (YouTube keeps it private until the audit passes)")
json.dump([yt], open("queue_youtube.json", "w")); Y.DRY = True; code, out = run(Y.main)
rec(code is None and "DRY-RUN upload yt1" in out, "the YouTube dry run picks up a due Short")

print(f"\nSUMMARY: {sum(R)} passed, {len(R) - sum(R)} failed")
