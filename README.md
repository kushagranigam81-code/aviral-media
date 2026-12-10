# aviral-media publisher
Free auto-publisher for Instagram + Facebook Reels (official Meta Graph API) on GitHub Actions. YouTube = YouTube Studio scheduling.
Safety: dry-run by default; timer posts only when repo variable LIVE=1; daytime IST only (08-21); max 2 posts per run;
only files in approved/ that are listed in queue.json with matching sha256 and last_frame_checked_by; caption must hold 63927 71476 and no banned text
(70806, RERA, prices, offers); OCR of the last frames must not show 70806; token only in GitHub secret META_TOKEN.
Add a reel: python3 add_to_queue.py FILE.mp4 "caption" ig,fb "2026-12-11T12:30"

## Stories (status) on Facebook and Instagram
Add an item to `queue_posts.json` (a JSON list). Two types:
- `story_image`: one 1080x1920 JPEG in `approved_images/`
- `story_video`: one short vertical MP4 in `approved/` (a reel file can be reused)

```json
[
  {
    "id": "2026-12-12-story-saturday",
    "type": "story_image",
    "platforms": ["ig", "fb"],
    "files": ["2026-12-12-story-saturday.jpg"],
    "caption": "Free paper check every Saturday. WhatsApp +91 63927 71476",
    "sha256": { "2026-12-12-story-saturday.jpg": "<sha256 of the file>" },
    "checked_by": "growth-hq: every frame viewed",
    "publish_after_ist": "2026-12-12T11:00"
  }
]
```

Rules: the caption is not shown on a story, so put +91 63927 71476 inside the picture or video itself; if a caption is given it must contain that number. `sha256` must match the file exactly. No 70806, RERA or prices anywhere. Upload the media file first, then the queue entry. Photo, carousel and text posts use the same file with type `image`, `carousel` or `text`.
