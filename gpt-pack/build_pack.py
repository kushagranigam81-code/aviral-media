#!/usr/bin/env python3
"""Build the public, read-only GPT review pack. Usage: build_pack.py OUTDIR BOARD_HTML [SHOTS_DIR]
Aggregates only. Every text file is scrubbed (tandava/tools/scrub.py); a hit aborts the build."""
import os, re, sys, json, html, shutil, datetime
sys.path.insert(0, "/mnt/project-files/tandava/tools")
from scrub import scrub
out, board = sys.argv[1], sys.argv[2]
shots = sys.argv[3] if len(sys.argv) > 3 else None
HQ = "/mnt/project-files/AVIRAL-GROWTH-HQ"; T = "/mnt/project-files/tandava"
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
stamp = now.strftime("%d %b %Y %I:%M %p IST")
os.makedirs(out, exist_ok=True); os.makedirs(out + "/screens", exist_ok=True)
files = {}
def put(name, text):
    text = re.sub(r"https://claude\.ai/artifact/\S+", "[private board link removed]", text)
    hits = scrub(text)
    if hits: raise SystemExit(f"SCRUB BLOCK {name}: {hits}")
    files[name] = text
    open(os.path.join(out, name), "w", encoding="utf-8").write(text)
def strip(t):
    t = re.sub(r'<div id="lock".*?</div>', "", t, count=1, flags=re.S)
    t = re.sub(r"<style.*?</style>|<script.*?</script>|<svg.*?</svg>", "", t, flags=re.S)
    t = re.sub(r"</(div|p|h\d|li|tr|section|b|span|button)>", "\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    return "\n".join(re.sub(r"[ \t]+", " ", l).strip() for l in t.splitlines() if l.strip())
btxt = strip(open(board, encoding="utf-8").read())
put("board-text.md", f"# Aviral Board, page text (test copy)\nGenerated {stamp}. This is the visible text of the board page, with the phone-setup screen removed. Owner taps are not shown here. Screenshots: screens/.\n\n```\n{btxt}\n```\n")
def tail_of(p, n): return open(p, encoding="utf-8").read()[:n]
put("approvals.md", f"# Approvals checklist (copy of AVIRAL-GROWTH-HQ/APPROVALS-REQUIRED.md)\nGenerated {stamp}. Read only. Only the owner can approve anything.\n\n" + open(HQ + "/APPROVALS-REQUIRED.md", encoding="utf-8").read())
put("tandava-log.md", f"# Tandava review log (copy of AVIRAL-GROWTH-HQ/TANDAVA.md)\nGenerated {stamp}. Read only. Findings you write go back through the route in FOR-GPT.md, not by editing this copy.\n\n" + open(HQ + "/TANDAVA.md", encoding="utf-8").read())
put("tasks.md", f"# Task list (copy of AVIRAL-GROWTH-HQ/TASK-TRACKER.md)\nGenerated {stamp}. Read only, aggregate task status.\n\n" + open(HQ + "/TASK-TRACKER.md", encoding="utf-8").read())
put("test-results.md", f"# Test results and known bugs (copy of AVIRAL-GROWTH-HQ/BUG-TRACKER.md)\nGenerated {stamp}. Anything not listed as tested was NOT tested.\n\n" + open(HQ + "/BUG-TRACKER.md", encoding="utf-8").read())
feed = json.load(open(T + "/growth-feed.json"))
def short(o):
    return json.dumps(o, indent=1, ensure_ascii=False)
put("growth.md", f"# Growth feed (aggregates only)\nGenerated {stamp}. Value null = not tracked yet; never guess it.\n\n```json\n{short(feed.get('current', feed))}\n```\n")
# health: from repo files, never invented
repo = os.path.dirname(os.path.abspath(out))
def jl(p):
    try: return json.load(open(os.path.join(repo, p)))
    except Exception: return None
qs = {}
for q in ("queue.json", "queue_posts.json", "queue_telegram.json", "queue_threads.json", "queue_youtube.json", "queue_whatsapp.json"):
    d = jl(q); qs[q] = len(d) if isinstance(d, (list, dict)) else None
st = jl("stats.json") or {}
status = {"generatedAt": now.isoformat(timespec="seconds"), "refresh": "daily by the Tandava thread, and on the owner's word 'refresh pack'",
  "queues_pending_items": qs, "followers_history_tail": (st.get("history") or [])[-3:],
  "health": "Health watch workflow health-watch.yml runs every 30 min and alerts only on problems. A live result is NOT read into this pack yet; do not report 'healthy' from this file.",
  "real_board": "private, owner key only, never in this pack"}
put("status.json", json.dumps(status, indent=1))
put("health.md", f"# Health status\nGenerated {stamp}.\n- Health watch (GitHub Action, every 30 min, alerts only on failure): configured in this repo. Live pass/fail is not copied here, so you cannot call anything healthy from this pack.\n- Queues pending (items): {json.dumps(qs)}\n- Source: queue and stats files in this repo.\n")
if shots and os.path.isdir(shots):
    for f in os.listdir(shots):
        if f.endswith(".png"): shutil.copy(os.path.join(shots, f), out + "/screens/" + f)
shot_list = sorted(os.listdir(out + "/screens"))
links = "".join(f'<li><a href="{n}">{n}</a></li>' for n in ["FOR-GPT.md","status.json","board-text.md","approvals.md","tasks.md","test-results.md","growth.md","health.md","tandava-log.md"]) + "".join(f'<li><a href="screens/{s}">screens/{s}</a></li>' for s in shot_list)
fg = open(os.path.join(out, "FOR-GPT.md"), encoding="utf-8").read() if os.path.exists(out + "/FOR-GPT.md") else ""
idx = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aviral GPT review pack</title></head><body style="font-family:system-ui;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.5"><h1>Aviral GPT review pack</h1><p>Public, read only, no secrets, no customer data. Generated {stamp}. Plain HTML, no JavaScript needed.</p><h2>Files</h2><ul>{links}</ul><h2>How to use this pack</h2><pre style="white-space:pre-wrap">{html.escape(fg)}</pre></body></html>"""
put("index.html", idx)
print("built", len(files), "files at", stamp)
