#!/usr/bin/env python3
"""GitHub often starts timed runs hours late or skips them. So a run that starts a little early
waits for today's next post instead of leaving it to a later run that may never come."""
import datetime as dt, time
import days
LIMIT = 150 * 60          # wait at most 2.5 hours

def seconds_to_wait(now):
    waiting = [due for _, due, done in days.on_day(now.date()) if not done]
    if not waiting or min(waiting) <= now: return 0      # nothing left today, or something is due right now
    gap = (min(waiting) - now).total_seconds()
    if gap > LIMIT or min(waiting).hour >= 21: return 0
    return int(gap) + 20

if __name__ == "__main__":
    s = seconds_to_wait(dt.datetime.now(days.IST))
    print(f"waiting {s // 60} min for today's next post" if s else "no wait needed")
    time.sleep(s)
