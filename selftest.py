#!/usr/bin/env python3
"""Gate dry run for the 12 Dec replacement reel and the YouTube test. Posts NOTHING (no secrets here)."""
import contextlib, io, json
import publisher as P, youtube_publish as Y
fails = 0
def gate(name, fn):
    global fails
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf): fn()
        print("PASS", name, buf.getvalue().strip())
    except SystemExit:
        fails += 1; print("FAIL", name, buf.getvalue().strip())

reel = "2026-12-12-stamp-duty-reel.mp4"
item = {"file": reel, "platforms": ["ig", "fb"], "publish_after_ist": "2026-12-12T12:30",
        "sha256": "a568adece715eac17c4c1517a7bdaef18f6b4c734cc216c1b657b16fa7d9c69a", "last_frame_checked_by": "growth-hq",
        "caption": "Registry ke time plot ke daam ke alawa kya lagta hai? Stamp duty: purush ke naam 7%, mahila ke naam 6%. Registration fee: 1%, deal price ya circle rate, jo zyada ho. Pehle se total kharcha jod lo, aur rates office se confirm kar lein.\n\nFree paper check every Saturday, 11 AM-2 PM. WhatsApp CHECKLIST to +91 63927 71476.\nSave kar lo, dost ko bhejo jo plot kharid raha hai.\n\n#StampDuty #RegistryCost #PlotInLucknow #LucknowProperty #KanpurRoad #PropertyPapers #PlotBuyingTips #RealEstateIndia"}
gate("stamp reel passes the publisher gate", lambda: P.check_item(item, "approved/" + reel))
text = P.ocr_last_frames("approved/" + reel).replace(" ", "")
found = [b for b in ["70806", "66665", "rera", "₹", "lakh", "persq", "discount"] if b in text]
fails += bool(found); print("FAIL" if found else "PASS", "no private number, RERA or rupee amounts seen in the video", found or "")
seen = "63927" in text and "71476" in text
fails += not seen; print("PASS" if seen else "FAIL", "public number 63927 71476 seen in the video")
yt = json.load(open("youtube-item.json", encoding="utf-8-sig"))[0]
gate("YouTube Short passes the gate", lambda: Y.check(yt, "approved/" + yt["file"]))
print(f"SUMMARY: {fails} failed")
