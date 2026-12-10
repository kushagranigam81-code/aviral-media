#!/usr/bin/env python3
"""Add an approved reel to queue.json (run after copying the mp4 into approved/ and checking its last frame by eye)."""
import hashlib, json, sys
f, cap, plats, when = sys.argv[1], sys.argv[2], sys.argv[3].split(","), sys.argv[4] if len(sys.argv) > 4 else None
q = json.load(open("queue.json"))
it = {"file": f, "caption": cap, "platforms": plats, "sha256": hashlib.sha256(open("approved/" + f, "rb").read()).hexdigest(), "last_frame_checked_by": "claude+owner-visual"}
if when: it["publish_after_ist"] = when
q.append(it); json.dump(q, open("queue.json", "w"), indent=1, ensure_ascii=False); print("queued", f)
