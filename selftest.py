#!/usr/bin/env python3
"""Tests for 'the time may move, the day may not'. Posts nothing: Meta, YouTube and ntfy are all faked."""
import contextlib, datetime as dt, hashlib, io, json, os, sys, tempfile
ROOT = os.getcwd(); sys.path.insert(0, ROOT)
os.environ["SKIP_OCR"] = "1"
import days, notify, publisher, publish_images, youtube_publish, wait
IST = days.IST
fails = 0
def ok(cond, name):
    global fails
    print(("PASS " if cond else "FAIL ") + name)
    if not cond: fails += 1

TODAY = dt.datetime.now(IST).date()
D = lambda n, t: f"{TODAY + dt.timedelta(days=n)}T{t}"
def at(hh, mm): return dt.datetime.combine(TODAY, dt.time(hh, mm), IST)

os.chdir(tempfile.mkdtemp()); os.mkdir("approved")
open("approved/a.mp4", "wb").write(b"x")
SHA = hashlib.sha256(b"x").hexdigest()
CAP = "Test. WhatsApp +91 63927 71476"
def reel(name, when):
    open("approved/" + name, "wb").write(b"x")
    return {"file": name, "platforms": ["ig", "fb"], "sha256": SHA, "last_frame_checked_by": "t", "publish_after_ist": when, "caption": CAP}
def save(f, v): json.dump(v, open(f, "w"))
def reset():
    for f in ("posted.json", "posted_youtube.json", "posted_posts.json", "posted_log.csv"):
        if os.path.exists(f): os.remove(f)
save("queue.json", [reel("yesterday.mp4", D(-1, "12:30")), reel("today.mp4", D(0, "12:30")), reel("tomorrow.mp4", D(1, "12:30"))])

calls = []
publisher.check_item = lambda it, path: None          # the safety gate has its own tests; these files are dummies
youtube_publish.check = lambda it, path: None
publisher.ig = lambda url, cap, tok, i: calls.append("ig " + url.rsplit("/", 1)[-1]) or "1"
publisher.fb = lambda url, cap, tok, p: calls.append("fb " + url.rsplit("/", 1)[-1]) or "2"
publisher.DRY = False; os.environ["META_TOKEN"] = "fake"
def run(mod, hh, mm):
    fake = lambda: at(hh, mm)
    if mod is youtube_publish: mod.now = fake
    else: mod.now_ist = fake
    with contextlib.redirect_stdout(io.StringIO()):
        try: mod.main()
        except SystemExit as e: print(e)

reset(); calls.clear(); run(publisher, 10, 0)
ok(calls == [], "before its time nothing posts, and yesterday's is not carried over")
run(publisher, 20, 45)
ok(sorted(calls) == ["fb today.mp4", "ig today.mp4"], "a late run (8:45 PM) still posts today's item, and only today's")
n = len(calls); run(publisher, 20, 55)
ok(len(calls) == n, "the next run does not post it twice")
reset(); calls.clear(); run(publisher, 21, 5)
ok(calls == [], "after 9 PM nothing is posted")

# images/text
save("queue_posts.json", [{"id": "old", "type": "text", "platforms": ["fb"], "publish_after_ist": D(-1, "12:00"), "caption": CAP},
                          {"id": "new", "type": "text", "platforms": ["fb"], "publish_after_ist": D(0, "12:00"), "caption": CAP}])
sent_posts = []
publish_images.fb_post = lambda it, cap, tok, page: sent_posts.append(it["id"]) or "3"
publish_images.DRY = False
reset(); run(publish_images, 20, 45); run(publish_images, 20, 55)
ok(sent_posts == ["new"], "text/photo posts: only today's, only once")

# youtube
yt = lambda i, when: {"id": i, "file": "a.mp4", "title": "t #Shorts", "description": CAP, "sha256": SHA, "upload_after_ist": when}
save("queue_youtube.json", [yt("yold", D(-1, "15:00")), yt("ynew", D(0, "15:00"))])
ups = []
youtube_publish.upload = lambda it, path, tok: ups.append(it["id"]) or "v"
youtube_publish.token = lambda: "fake"
youtube_publish.DRY = False
reset(); run(youtube_publish, 20, 45); run(youtube_publish, 20, 55)
ok(ups == ["ynew"], "YouTube: only today's, only once")

# alerts
alerts = []
notify.send = lambda title, msg: alerts.append((title, msg)) or True
reset(); save("posted.json", {"yesterday.mp4:ig": {}, "yesterday.mp4:fb": {}})
save("queue_posts.json", []); save("queue_youtube.json", [])
st = {}
notify.reminders(at(14, 0), st); ok(alerts == [], "no reminder before 6 PM")
notify.reminders(at(18, 10), st); notify.reminders(at(19, 0), st)
ok(len(alerts) == 1 and "pending" in alerts[0][0] and "Facebook, Instagram" in alerts[0][1], "one reminder at 6 PM naming the platforms")
notify.reminders(at(20, 5), st); notify.reminders(at(20, 40), st)
ok(len(alerts) == 2 and alerts[1][0].startswith("URGENT"), "one urgent alert at 8 PM")
alerts.clear(); save("posted.json", {"yesterday.mp4:ig": {}, "yesterday.mp4:fb": {}, "today.mp4:ig": {"at_ist": D(0, "12:31")}})
notify.reminders(at(18, 10), {})
ok(len(alerts) == 1 and alerts[0][1].startswith("Not out yet: Facebook."), "only the platform still missing is named")
alerts.clear(); save("posted.json", {k: {"at_ist": D(0, "12:31")} for k in ("yesterday.mp4:ig", "yesterday.mp4:fb", "today.mp4:ig", "today.mp4:fb")})
notify.reminders(at(18, 10), {}); notify.reminders(at(20, 10), {})
ok(alerts == [], "all posted: no reminders")
alerts.clear(); save("posted.json", {"today.mp4:ig": {}, "today.mp4:fb": {}}); st = {}
notify.reminders(at(9, 0), st); notify.reminders(at(9, 10), st)
ok(len(alerts) == 1 and "missed" in alerts[0][0].lower(), "a missed day is reported once next morning")

# waiting for the next slot
reset(); save("posted.json", {})
ok(wait.seconds_to_wait(at(10, 30)) == 7220, "a run at 10:30 waits for the 12:30 post")
ok(wait.seconds_to_wait(at(8, 30)) == 0, "a run 4 hours early does not wait")
ok(wait.seconds_to_wait(at(13, 0)) == 0, "something overdue today: post at once")
save("posted.json", {"today.mp4:ig": {}, "today.mp4:fb": {}})
ok(wait.seconds_to_wait(at(11, 0)) == 0, "nothing left today: no wait")

# the real queue still reads cleanly
os.chdir(ROOT)
print("real queue, pending today:", days.pending(TODAY) if os.path.exists("queue.json") else "n/a")
print("SUMMARY:", fails, "failed")
sys.exit(1 if fails else 0)
