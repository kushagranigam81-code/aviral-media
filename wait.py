#!/usr/bin/env python3
"""GitHub often starts timed runs hours late or skips them. So a run that starts a little early
waits for today's next post instead of leaving it to a later run that may never come.
After posting, the publisher also starts one follow-on run that waits for the next post due within
2 hours (--next prints its time; that run gets it back in the UNTIL variable)."""
import datetime as dt, os, sys, time
import days
LIMIT = 150 * 60                  # wait at most 2.5 hours
STAY = dt.timedelta(hours=2)      # stay on for a post due within 2 hours

def seconds_to_wait(now):
    waiting = [due for _, due, done in days.on_day(now.date()) if not done]
    if not waiting or min(waiting) <= now: return 0      # nothing left today, or something is due right now
    gap = (min(waiting) - now).total_seconds()
    if gap > LIMIT or min(waiting).hour >= 21: return 0
    return int(gap) + 20

def next_due(now):
    """Today's next post still ahead of us and worth staying on for, or None.
    Overdue items are ignored, so a post that keeps failing can never start a loop."""
    later = [due for _, due, done in days.on_day(now.date()) if not done and due > now]
    if not later: return None
    due = min(later)
    return None if due - now > STAY or due.hour >= 21 else due

def seconds_until(target, now):
    try: due = dt.datetime.fromisoformat(target)
    except ValueError: return 0
    if due.tzinfo is None: due = due.replace(tzinfo=days.IST)
    gap = (due - now).total_seconds()
    return int(min(gap + 20, LIMIT)) if gap > 0 else 0

if __name__ == "__main__":
    now = dt.datetime.now(days.IST)
    if "--next" in sys.argv:
        due = next_due(now)
        if due: print(due.isoformat(timespec="seconds"))
        sys.exit(0)
    until = os.environ.get("UNTIL", "").strip()
    s = seconds_until(until, now) if until else seconds_to_wait(now)
    print(f"waiting {s // 60} min for today's next post" if s else "no wait needed")
    time.sleep(s)
