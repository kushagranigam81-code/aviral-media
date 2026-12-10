#!/usr/bin/env python3
"""Daily account stats for the command-central app (official Graph API, read-only). Writes stats.json. Needs META_TOKEN."""
import datetime as dt, json, os, urllib.parse, urllib.request
V = "https://graph.facebook.com/v21.0"; IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
tok = os.environ.get("META_TOKEN"); 
if not tok: raise SystemExit("no token: skipping stats")
def g(path, **p):
    p["access_token"] = tok
    try: return json.load(urllib.request.urlopen(V + path + "?" + urllib.parse.urlencode(p), timeout=60))
    except Exception as e: return {"error": str(e).replace(tok, "***")[:120]}
fb = g("/" + os.environ.get("PAGE_ID", "1408297795709670"), fields="name,fan_count,followers_count")
ig = g("/" + os.environ.get("IG_ID", "17841472215305990"), fields="username,followers_count,media_count")
# newer metrics (legacy impressions/reach were retired by Meta in 2026)
fbi = g("/" + os.environ.get("PAGE_ID", "1408297795709670") + "/insights", metric="page_media_view,page_total_media_view_unique,page_follows", period="days_28")
igi = g("/" + os.environ.get("IG_ID", "17841472215305990") + "/insights", metric="views,reach,total_interactions", period="day", metric_type="total_value")
media = g("/" + os.environ.get("IG_ID", "17841472215305990") + "/media", fields="id,timestamp,media_product_type,permalink,like_count,comments_count", limit="12")
posts = []
for m in (media.get("data") or [])[:12]:
    ins = g("/" + m["id"] + "/insights", metric="views,reach,saved,shares")
    vals = {d["name"]: (d.get("values") or [{}])[0].get("value") for d in (ins.get("data") or [])}
    posts.append({**m, **vals})
s = json.load(open("stats.json")) if os.path.exists("stats.json") else {"history": []}
today = dt.datetime.now(IST).date().isoformat()
def flat(r): return {d["name"]: ((d.get("values") or [{}])[-1].get("value") if d.get("values") else (d.get("total_value") or {}).get("value")) for d in (r.get("data") or [])}
s["fb_insights"], s["ig_insights"], s["ig_posts"] = flat(fbi), flat(igi), posts
s["fb"], s["ig"], s["updated"] = fb, ig, dt.datetime.now(IST).isoformat(timespec="minutes")
row = {"date": today, "fb": fb.get("followers_count") or fb.get("fan_count"), "ig": ig.get("followers_count"), "ig_media": ig.get("media_count")}
s["history"] = [h for h in s["history"] if h["date"] != today][-90:] + [row]
json.dump(s, open("stats.json", "w"), indent=1)
print("stats ok", row)
