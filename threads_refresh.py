#!/usr/bin/env python3
"""Keeps the Threads key alive. A Threads key lasts 60 days and can be renewed once it is a day old.
Weekly check: if the key is 25+ days old, renew it. If the repo secret GH_PAT is set, the new key is saved into the
THREADS_TOKEN secret by the workflow; if not, the owner gets a phone alert from day 45 to renew it by hand.
The key is never printed. State (only a date) lives in threads_state.json."""
import datetime as dt, json, os, sys, urllib.error, urllib.parse, urllib.request
import notify
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
OUT = os.environ.get("NEW_TOKEN_FILE", "new_threads_token.txt")

def load_state():
    try: return json.load(open("threads_state.json"))
    except Exception: return {}

def refresh(tok):
    q = urllib.parse.urlencode({"grant_type": "th_refresh_token", "access_token": tok})
    try: return json.load(urllib.request.urlopen("https://graph.threads.net/refresh_access_token?" + q, timeout=60))["access_token"]
    except urllib.error.HTTPError as e: print("refresh refused:", e.code); return None
    except Exception as e: print("refresh failed:", type(e).__name__); return None

def main(today=None):
    today = today or dt.datetime.now(IST).date()
    st = load_state(); tok = os.environ.get("THREADS_TOKEN", "").strip()
    if not tok: print("Threads key not added yet: nothing to renew"); return 0
    try: age = (today - dt.date.fromisoformat(st["token_set_on"])).days
    except Exception: print("no start date saved yet (threads_state.json)"); return 0
    print(f"Threads key is {age} days old")
    if age < 25: return 0
    if os.environ.get("CAN_SAVE") == "1":
        new = refresh(tok)
        if new:
            open(OUT, "w").write(new); print("renewed: the workflow will save it"); return 0
        notify.send("Threads key problem", "The Threads key could not be renewed automatically. Open GitHub Actions to see why.")
        return 1
    if age >= 45:
        notify.send("Threads key runs out soon", f"Renew the Threads key within {60 - age} days or Threads posting stops.")
    return 0

if __name__ == "__main__": sys.exit(main())
