#!/usr/bin/env python3
"""Auto-collect daemon — tự động thu thập hoạt động định kỳ (không cần đăng nhập).

Dùng cho:
  • Cron:   0 6,18 * * *  python3 auto_collect.py >> crawl.log 2>&1
  • Render Background Worker:  python3 auto_collect.py --loop
  • Chạy một lần:             python3 auto_collect.py

Chỉ đọc 4 cổng công khai của Trường (CTSV, Lịch sự kiện, Tin tức, Khoa CNTT).
Lỗi mạng một nguồn KHÔNG làm hỏng toàn bộ lượt thu thập.
"""
from __future__ import annotations

import argparse
import sys
import time

from drl import crawler, database


def run_once() -> dict:
    """Chạy một lượt thu thập và lưu vào DB. Trả về tóm tắt."""
    try:
        records, status = crawler.crawl_to_records(
            max_pages=2, per_page=40, activity_only=True, upcoming_only=True)
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": f"{type(exc).__name__}: {exc}", "records": 0}
    if not records:
        return {"ok": True, "saved": 0, "status": status}
    res = crawler.save_crawled_posts(records)
    return {"ok": True, "saved": res.get("n_activities", 0), "status": status}


def main() -> int:
    ap = argparse.ArgumentParser(description="Smart DRL Assistant — auto collector")
    ap.add_argument("--loop", action="store_true", help="chạy lặp vô hạn (Render worker)")
    ap.add_argument("--interval", type=int, default=3600, help="giây giữa các lượt (loop)")
    args = ap.parse_args()

    database.init_db()
    print(f"[auto_collect] start (loop={args.loop}, interval={args.interval}s)", flush=True)
    while True:
        summary = run_once()
        ts = time.strftime("%Y-%m-%d %H:%M:%S")
        if summary.get("ok"):
            print(f"[{ts}] OK — lưu {summary.get('saved', 0)} hoạt động", flush=True)
        else:
            print(f"[{ts}] LỖI — {summary.get('error')}", flush=True)
        if not args.loop:
            break
        time.sleep(args.interval)
    return 0


if __name__ == "__main__":
    sys.exit(main())
