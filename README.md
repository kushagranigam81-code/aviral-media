# aviral-media publisher
Free auto-publisher for Instagram + Facebook Reels (official Meta Graph API) on GitHub Actions. YouTube = YouTube Studio scheduling.
Safety: dry-run by default; timer posts only when repo variable LIVE=1; daytime IST only (08-21); max 2 posts per run;
only files in approved/ that are listed in queue.json with matching sha256 and last_frame_checked_by; caption must hold 63927 71476 and no banned text
(70806, RERA, prices, offers); OCR of the last frames must not show 70806; token only in GitHub secret META_TOKEN.
Add a reel: python3 add_to_queue.py FILE.mp4 "caption" ig,fb "2026-12-11T12:30"
