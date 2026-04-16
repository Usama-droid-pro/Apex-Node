import argparse
import json
import calendar
from datetime import datetime
from reddit_scraper import scrape_all_parallel
from post_filter import PostFilter


def main():
    now = datetime.now()

    parser = argparse.ArgumentParser(
        description="Reddit SAAS Scraper — parallel multi-browser edition",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Scrape March 2025 across all subreddits with 10 parallel browsers
  python main.py --month 3 --year 2025

  # Scrape just one subreddit in headless mode
  python main.py --subreddit SaaS --month 3 --year 2025 --workers 1

  # Scrape current month, 8 workers, visible browsers
  python main.py --no-headless --workers 8
        """,
    )

    # ── Source ──────────────────────────────────────────────────────────────
    parser.add_argument(
        "--subreddits",
        type=str,
        default=None,
        help="Comma-separated list of subreddits (default: built-in list of 51)",
    )
    parser.add_argument(
        "--subreddits-file",
        type=str,
        default=None,
        help="Path to a JSON file containing a list of subreddit names",
    )

    # ── Date window ─────────────────────────────────────────────────────────
    parser.add_argument(
        "--month",
        type=int,
        default=now.month,
        choices=range(1, 13),
        metavar="MONTH",
        help=f"Month to scrape (1-12). Defaults to current month ({now.month})",
    )
    parser.add_argument(
        "--year",
        type=int,
        default=now.year,
        help=f"Year to scrape. Defaults to current year ({now.year})",
    )
    parser.add_argument(
        "--no-date-filter",
        action="store_true",
        default=False,
        help="Disable month/year filtering and scrape as many posts as --limit allows",
    )
    parser.add_argument(
        "--from-date",
        type=str,
        default=None,
        metavar="YYYY-MM-DD",
        help="Start date for a custom range (inclusive). Overrides --month/--year.",
    )
    parser.add_argument(
        "--to-date",
        type=str,
        default=None,
        metavar="YYYY-MM-DD",
        help="End date for a custom range (inclusive). Overrides --month/--year.",
    )

    # ── Volume & performance ────────────────────────────────────────────────
    parser.add_argument(
        "--limit",
        type=int,
        default=500,
        help="Max posts to collect per subreddit (default: 500)",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=10,
        help="Number of parallel browser windows (default: 10)",
    )

    # ── Browser ─────────────────────────────────────────────────────────────
    parser.add_argument(
        "--headless",
        action="store_true",
        default=True,
        help="Run browsers in headless mode (default: True)",
    )
    parser.add_argument(
        "--no-headless",
        action="store_false",
        dest="headless",
        help="Show browser windows (useful for debugging)",
    )

    # ── Output ──────────────────────────────────────────────────────────────
    parser.add_argument(
        "--output",
        type=str,
        default=None,
        help="Output JSON filename. Default: output_YYYY_MM.json",
    )

    args = parser.parse_args()

    # ── Resolve subreddit list ───────────────────────────────────────────────
    if args.subreddits:
        subreddit_list = [s.strip() for s in args.subreddits.split(",") if s.strip()]
    elif args.subreddits_file:
        with open(args.subreddits_file, "r", encoding="utf-8") as f:
            subreddit_list = json.load(f)
    else:
        # Default: use the engine's curated list
        import os
        default_path = os.path.join(
            os.path.dirname(__file__),
            "..",
            "src",
            "engines",
            "reddit-engine",
            "data",
            "subreddits.json",
        )
        with open(default_path, "r", encoding="utf-8") as f:
            subreddit_list = json.load(f)

    # ── Determine date window ────────────────────────────────────────────────
    from_date = args.from_date  # YYYY-MM-DD or None
    to_date   = args.to_date    # YYYY-MM-DD or None

    if from_date and to_date:
        # Explicit date range — overrides month/year
        month = year = None
        date_label = f"{from_date} → {to_date}"
    elif args.no_date_filter:
        month = year = None
        date_label = "no date filter (latest)"
    else:
        month = args.month
        year  = args.year
        date_label = f"{calendar.month_name[month]} {year}"

    print(f"\n📋  Subreddits  : {len(subreddit_list)}")
    print(f"📅  Date window : {date_label}")
    print(f"⚙️   Workers     : {args.workers}")
    print(f"📦  Limit/sub   : {args.limit}\n")

    # ── Run parallel scrape ──────────────────────────────────────────────────
    posts = scrape_all_parallel(
        subreddit_list,
        month=month,
        year=year,
        from_date=from_date,
        to_date=to_date,
        limit_per_subreddit=args.limit,
        workers=args.workers,
        headless=args.headless,
    )

    # ── Save ALL raw posts (PostFilter = console info only) ──────────────────
    # The Node.js LLM pipeline does the real quality filtering.
    post_filter = PostFilter()
    keyword_matches = post_filter.filter_posts(posts)
    print(f"\n📊  Scraped : {len(posts)} raw posts  |  🔍 Keyword hints: {len(keyword_matches)}")
    print("-" * 55)
    for p in posts[:10]:
        print(f"[{p.subreddit}] {p.title[:75]}")
    if len(posts) > 10:
        print(f"… and {len(posts) - 10} more")

    if args.output:
        output_file = args.output
    elif month and year:
        output_file = f"output_{year}_{month:02d}.json"
    else:
        output_file = "output.json"

    with open(output_file, "w", encoding="utf-8") as f:
        json.dump([p.model_dump() for p in posts], f, indent=2, default=str)

    print(f"\n✅  Saved {len(posts)} raw posts → {output_file}")


if __name__ == "__main__":
    main()
