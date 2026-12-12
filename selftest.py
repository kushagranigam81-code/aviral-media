#!/usr/bin/env python3
"""Runs the real safety gate (captions, fingerprints, picture text reading) over the queued evening posts. Posts nothing."""
import json, os, sys
sys.path.insert(0, os.getcwd())
import publish_images as P
q = json.load(open("queue_posts.json"))
fails = 0
ids = [i["id"] for i in q]
print(("PASS" if len(ids) == len(set(ids)) else "FAIL") + " no duplicate ids"); fails += len(ids) != len(set(ids))
days = [i["publish_after_ist"][:10] for i in q]
print(("PASS" if len(days) == len(set(days)) else "FAIL") + " one evening post per day"); fails += len(days) != len(set(days))
for it in q:
    try:
        P.check_item(it)
        print("PASS gate accepts", it["id"], it["type"], it["platforms"], it["publish_after_ist"])
    except SystemExit:
        print("FAIL gate refused", it["id"]); fails += 1
print("SUMMARY:", fails, "failed")
sys.exit(1 if fails else 0)
