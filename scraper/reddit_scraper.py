"""
reddit_scraper.py  —  Reddit scraper using Arctic Shift + Reddit JSON API

Strategy:
  1. For historical data (specific month/year):
       → Arctic Shift API (https://arctic-shift.photon-reddit.com)
         Returns posts filtered by exact date range, up to 100 per page.
         Paginate via created_utc of the last post in each page.
  2. For no-date-filter (latest posts):
       → Reddit public JSON API (reddit.com/r/{sub}/new.json)
         Fast and simple for current content.

Why not Selenium:
  Selenium had to scroll through ALL newer months post-by-post at 2s/scroll.
  For a busy subreddit that's hundreds of scrolls before reaching the target.
  These APIs return the right posts directly and paginate in milliseconds.
"""
from __future__ import annotations

import time
import calendar
from datetime import datetime, timezone
from typing import List, Optional
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests

from models import RedditPost


# ─── HTTP session ─────────────────────────────────────────────────────────────

_SESSION = requests.Session()
_SESSION.headers.update({
    "User-Agent": "SaaSFinderBot/1.0 (research tool; contact: admin@saas-finder.com)",
    "Accept": "application/json",
})

ARCTIC_SHIFT_BASE = "https://arctic-shift.photon-reddit.com/api/posts/search"


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _get_with_retry(url: str, params: dict, retries: int = 3) -> Optional[dict]:
    for attempt in range(retries):
        try:
            resp = _SESSION.get(url, params=params, timeout=20)
            if resp.status_code == 429:
                wait = int(resp.headers.get("Retry-After", 10))
                print(f"  [!] Rate-limited, waiting {wait}s …")
                time.sleep(wait)
                continue
            if resp.status_code in (403, 404):
                print(f"  [!] HTTP {resp.status_code} for {url}")
                return None
            resp.raise_for_status()
            return resp.json()
        except requests.RequestException as e:
            print(f"  [!] Request error (attempt {attempt + 1}/{retries}): {e}")
            if attempt < retries - 1:
                time.sleep(3)
    return None


def _make_reddit_post(raw: dict, subreddit: str) -> Optional[RedditPost]:
    """Build a RedditPost from either API's raw dict."""
    post_id: str = raw.get("id", "")
    if not post_id:
        return None
    title = raw.get("title", "").strip()
    permalink = raw.get("permalink", "")
    url = (f"https://www.reddit.com{permalink}"
           if permalink else raw.get("url", ""))
    body = raw.get("selftext", "").strip()
    if body in ("[deleted]", "[removed]"):
        body = ""
    return RedditPost(
        id=post_id,
        title=title,
        content=body,
        url=url,
        subreddit=raw.get("subreddit", subreddit),
        created_utc=float(raw.get("created_utc", 0)),
        score=int(raw.get("score", 0)),
        num_comments=int(raw.get("num_comments", 0)),
        author=str(raw.get("author", "unknown")),
    )


# ─── Arctic Shift scraper (historical months) ─────────────────────────────────

def _scrape_arctic_shift_range(
    subreddit: str,
    after_iso: str,
    before_iso: str,
    limit: int,
    label: str = "",
) -> List[RedditPost]:
    """
    Fetch posts from Arctic Shift for an arbitrary ISO date range.
    Paginates by advancing 'after' using the last seen created_utc.
    """
    posts: List[RedditPost] = []
    seen_ids: set = set()
    page = 0
    current_after = after_iso

    print(f"[Arctic Shift] r/{subreddit} — fetching {label or f'{after_iso[:10]} → {before_iso[:10]}'} …")

    while len(posts) < limit:
        params = {
            "subreddit": subreddit,
            "after":  current_after,
            "before": before_iso,
            "limit":  100,
            "sort":   "asc",   # oldest first so we can advance cursor naturally
        }

        data = _get_with_retry(ARCTIC_SHIFT_BASE, params)
        if data is None:
            print(f"[Arctic Shift] r/{subreddit} — request failed, stopping.")
            break

        batch = data.get("data", [])
        if not batch:
            print(f"[Arctic Shift] r/{subreddit} — no more posts in window.")
            break

        page += 1
        batch_collected = 0

        for raw in batch:
            if len(posts) >= limit:
                break
            pid = raw.get("id", "")
            if pid in seen_ids:
                continue
            seen_ids.add(pid)
            post = _make_reddit_post(raw, subreddit)
            if post:
                posts.append(post)
                batch_collected += 1

        print(
            f"[Arctic Shift] r/{subreddit} — page {page:>2}: "
            f"+{batch_collected:>3} posts  (total: {len(posts):>4})"
        )

        if len(posts) >= limit:
            break

        # Advance cursor: set after = last post's timestamp + 1 second
        last_ts = batch[-1].get("created_utc", 0)
        if not last_ts:
            break
        # Convert to ISO for next request
        next_dt = datetime.fromtimestamp(last_ts + 1, tz=timezone.utc)
        current_after = next_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

        # Polite delay
        time.sleep(0.5)

    print(f"[Arctic Shift] r/{subreddit} — done: {len(posts)} posts")
    return posts


def _scrape_arctic_shift(
    subreddit: str,
    month: int,
    year: int,
    limit: int,
) -> List[RedditPost]:
    """Convenience wrapper: builds ISO timestamps from month/year and delegates."""
    import calendar as _cal
    last_day = _cal.monthrange(year, month)[1]
    after_iso  = f"{year}-{month:02d}-01T00:00:00Z"
    before_iso = f"{year}-{month:02d}-{last_day}T23:59:59Z"
    label = f"{_cal.month_name[month]} {year}"
    return _scrape_arctic_shift_range(subreddit, after_iso, before_iso, limit, label)


# ─── Reddit JSON API scraper (latest/no-date-filter) ─────────────────────────

def _scrape_reddit_api(
    subreddit: str,
    limit: int,
) -> List[RedditPost]:
    """Fetch the latest posts using Reddit's public JSON API."""
    posts: List[RedditPost] = []
    seen_ids: set = set()
    after: Optional[str] = None
    page = 0

    print(f"[Reddit API] r/{subreddit} — fetching latest {limit} posts …")

    while len(posts) < limit:
        params: dict = {"limit": 100, "raw_json": 1}
        if after:
            params["after"] = after

        url = f"https://www.reddit.com/r/{subreddit}/new.json"
        data = _get_with_retry(url, params)
        if data is None:
            break

        page += 1
        batch = data.get("data", {}).get("children", [])
        if not batch:
            break

        batch_collected = 0
        for child in batch:
            if len(posts) >= limit:
                break
            p = child.get("data", {})
            pid = p.get("id", "")
            if not pid or pid in seen_ids:
                continue
            seen_ids.add(pid)
            post = _make_reddit_post(p, subreddit)
            if post:
                posts.append(post)
                batch_collected += 1

        print(
            f"[Reddit API] r/{subreddit} — page {page:>2}: "
            f"+{batch_collected:>3} posts  (total: {len(posts):>4})"
        )

        after = data.get("data", {}).get("after")
        if not after:
            break

        time.sleep(1)

    print(f"[Reddit API] r/{subreddit} — done: {len(posts)} posts")
    return posts


# ─────────────────────────────────────────────────────────────────────────────
#  Public entry point (same API as old Selenium version)
# ─────────────────────────────────────────────────────────────────────────────

def scrape_one(
    subreddit: str,
    *,
    month: Optional[int] = None,
    year: Optional[int] = None,
    from_date: Optional[str] = None,   # YYYY-MM-DD
    to_date: Optional[str] = None,     # YYYY-MM-DD
    limit: int = 300,
    headless: bool = True,   # ignored — kept for API compatibility
) -> List[RedditPost]:
    """
    Scrape a subreddit. Priority:
      1. from_date + to_date  → arbitrary day-level range via Arctic Shift
      2. month + year         → calendar month via Arctic Shift
      3. neither              → latest posts via Reddit JSON API
    """
    if from_date and to_date:
        after_iso  = f"{from_date}T00:00:00Z"
        before_iso = f"{to_date}T23:59:59Z"
        return _scrape_arctic_shift_range(subreddit, after_iso, before_iso, limit)
    if month and year:
        return _scrape_arctic_shift(subreddit, month, year, limit)
    return _scrape_reddit_api(subreddit, limit)


# ─────────────────────────────────────────────────────────────────────────────
#  Parallel orchestrator
# ─────────────────────────────────────────────────────────────────────────────

def scrape_all_parallel(
    subreddits: List[str],
    *,
    month: Optional[int] = None,
    year: Optional[int] = None,
    from_date: Optional[str] = None,   # YYYY-MM-DD
    to_date: Optional[str] = None,     # YYYY-MM-DD
    limit_per_subreddit: int = 300,
    workers: int = 3,        # Arctic Shift is generous but stay polite
    headless: bool = True,   # ignored
) -> List[RedditPost]:
    all_posts: List[RedditPost] = []

    if from_date and to_date:
        window_label = f"{from_date} → {to_date}"
        source = "Arctic Shift (date range)"
    elif month and year:
        window_label = f"{calendar.month_name[month]} {year}"
        source = "Arctic Shift"
    else:
        window_label = "no date filter (latest)"
        source = "Reddit API"

    print(f"\n{'═' * 55}")
    print(f"  🚀  Parallel Scrape — {len(subreddits)} subreddits / {workers} workers")
    print(f"  📡  Source : {source}")
    print(f"  📅  Target : {window_label}")
    print(f"{'═' * 55}\n")

    with ThreadPoolExecutor(max_workers=workers) as executor:
        futures = {
            executor.submit(
                scrape_one,
                sub,
                month=month,
                year=year,
                from_date=from_date,
                to_date=to_date,
                limit=limit_per_subreddit,
            ): sub
            for sub in subreddits
        }

        completed = 0
        for future in as_completed(futures):
            sub = futures[future]
            completed += 1
            try:
                result = future.result()
                all_posts.extend(result)
                print(
                    f"  ✅  [{completed}/{len(subreddits)}] r/{sub} "
                    f"→ {len(result)} posts  (total so far: {len(all_posts)})"
                )
            except Exception as e:
                print(f"  ❌  [{completed}/{len(subreddits)}] r/{sub} failed: {e}")

    print(f"\n{'═' * 55}")
    print(f"  🏁  Scrape complete — {len(all_posts)} posts across all subreddits")
    print(f"{'═' * 55}\n")
    return all_posts


# ─────────────────────────────────────────────────────────────────────────────
#  Legacy class wrapper
# ─────────────────────────────────────────────────────────────────────────────

class RedditScraper:
    """Thin wrapper kept for backward compatibility."""

    def __init__(self, headless: bool = True):
        self.headless = headless

    def scrape_subreddit(
        self,
        subreddit: str,
        limit: int = 50,
        month: Optional[int] = None,
        year: Optional[int] = None,
    ) -> List[RedditPost]:
        return scrape_one(subreddit, month=month, year=year, limit=limit)
