#!/usr/bin/env python3
"""Read-only check: can the publisher's token reach the Aviral Instagram account? Posts nothing."""
import json, os, sys, urllib.error, urllib.parse, urllib.request
V = "https://graph.facebook.com/v21.0"
tok, ig = os.environ.get("META_TOKEN", ""), os.environ.get("IG_ID", "")
if ig != "17841472215305990": sys.exit("STOP: IG_ID is not the Aviral Instagram account")

def get(path, **p):
    p["access_token"] = tok
    try: return json.load(urllib.request.urlopen(f"{V}/{path}?" + urllib.parse.urlencode(p), timeout=60))
    except urllib.error.HTTPError as e: sys.exit(f"Instagram NOT reachable: {e.code} {e.read().decode()[:300].replace(tok, '***')}")

print("Instagram reachable:", get(ig, fields="username").get("username"))
get(f"{ig}/content_publishing_limit")
print("Instagram publishing permission: OK")
