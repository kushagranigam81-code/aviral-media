#!/usr/bin/env python3
"""Write gpt-pack/manifest.json: the list of files the read-only connector may serve. Usage: make_manifest.py PACKDIR
Only .md/.json/.txt, at most one sub-folder, scrubbed (tandava/tools/scrub.py). A file with a scrub hit is left out and reported."""
import os, re, sys, json
sys.path.insert(0, "/mnt/project-files/tandava/tools")
from scrub import scrub
pack = sys.argv[1]; ok = []; skipped = []
NAME = re.compile(r"^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,79}/)?[A-Za-z0-9][A-Za-z0-9._-]{0,79}\.(?:md|json|txt)$")
for root, dirs, files in os.walk(pack):
    dirs[:] = [d for d in dirs if d != "screens"]
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), pack).replace(os.sep, "/")
        if rel in ("manifest.json", "build_pack.py") or not NAME.match(rel): continue
        hits = scrub(open(os.path.join(root, f), encoding="utf-8", errors="ignore").read())
        (skipped if hits else ok).append(rel)
json.dump({"generated": True, "files": sorted(ok)}, open(os.path.join(pack, "manifest.json"), "w"), indent=1)
print("manifest:", len(ok), "files; skipped by scrub:", skipped)
