"""Single-process, bounded background quick scans with truthful per-source progress.
Jobs are ephemeral: a service restart discards progress, not committed source posts.
Only the coordinator writes SQLite; two workers fetch independent sources.
"""
import copy
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests
from drl import crawler, database

_lock = threading.RLock()
_jobs = {}
_active = None


class QuickSession(requests.Session):
    """Request timeouts plus a cooperative per-source network budget.
    This is not a hard kill of a socket/DNS call; in-flight requests can overrun.
    """
    def __init__(self, budget=40, on_retry=None):
        super().__init__()
        self.headers.update({'User-Agent': crawler.USER_AGENT, 'Accept-Language': 'vi,en;q=0.8'})
        self.deadline = time.monotonic() + budget
        self.on_retry = on_retry

    def request(self, method, url, **kwargs):
        # Retry only idempotent reads, once, within the same source budget.
        for attempt in range(2):
            remaining = self.deadline - time.monotonic()
            if remaining <= 0:
                raise requests.Timeout('Nguồn đã dùng hết thời gian quét nhanh; thử lại ở lượt sau.')
            kwargs['timeout'] = (min(4, remaining), min(12, remaining))
            try:
                return super().request(method, url, **kwargs)
            except (requests.Timeout, requests.ConnectionError):
                if attempt or method.upper() not in ('GET', 'HEAD') or self.deadline - time.monotonic() < 4:
                    raise
                if self.on_retry:
                    self.on_retry('Nguồn phản hồi chậm; đang thử kết nối lại một lần…')


def snapshot(job_id):
    with _lock:
        return copy.deepcopy(_jobs.get(job_id))


def _update(job_id, key, **changes):
    with _lock:
        row = next(x for x in _jobs[job_id]['sources'] if x['key'] == key)
        row.update(changes)


def start():
    global _active
    with _lock:
        if _active and _jobs[_active]['state'] == 'running':
            return snapshot(_active)
        while len(_jobs) >= 10:
            _jobs.pop(next(iter(_jobs)))
        jid = uuid.uuid4().hex
        _jobs[jid] = {
            'id': jid, 'state': 'running', 'mode': 'quick', 'started_at': time.time(),
            'completed': 0, 'total': len(crawler.ALL_SOURCES), 'n_records': 0,
            'sources': [{'key': k, 'name': v.name, 'state': 'queued', 'message': 'Đang chờ lượt', 'collected': 0}
                        for k, v in crawler.ALL_SOURCES.items()],
            'result': {'status': [], 'n_records': 0, 'saved': {}},
        }
        _active = jid
        threading.Thread(target=_run, args=(jid,), daemon=True, name='crawl-coordinator').start()
        return snapshot(jid)


def _run(jid):
    try:
        known = set(database.query_df('SELECT url FROM SourcePosts WHERE url IS NOT NULL')['url'])
        totals = {}

        def fetch(key):
            _update(jid, key, state='fetching', message='Đang kết nối nguồn')
            try:
                with QuickSession(on_retry=lambda text: _update(jid, key, message=text)) as session:
                    return crawler.crawl_to_records(
                        source_keys=[key], max_pages=1, per_page=10, known_urls=known, session=session,
                        progress=lambda text: _update(jid, key, message=text),
                    )
            except Exception:
                return [], [{'Nguồn': crawler.ALL_SOURCES[key].name, 'Trạng thái': 'Lỗi',
                             'Số mục': 0, 'Ghi chú': 'Nguồn chưa phản hồi thành công. Có thể thử lại lượt sau.'}]

        with ThreadPoolExecutor(max_workers=2, thread_name_prefix='source-fetch') as pool:
            tasks = {pool.submit(fetch, key): key for key in crawler.ALL_SOURCES}
            for future in as_completed(tasks):
                key = tasks[future]
                records, statuses = future.result()
                _update(jid, key, state='saving', message=f'Đang lưu và phân tích {len(records)} bài', collected=len(records))
                # Skip saved URLs for ALL quick-scan adapters, without changing legacy full scans.
                fresh = [r for r in records if r.get('url') not in known]
                try:
                    saved = crawler.save_crawled_posts(fresh, progress=lambda text: _update(jid, key, message=text)) if fresh else {}
                    known.update(r['url'] for r in fresh if r.get('url'))
                    for name, value in saved.items():
                        if isinstance(value, (int, float)):
                            totals[name] = totals.get(name, 0) + value
                except Exception:
                    statuses.append({'Nguồn': crawler.ALL_SOURCES[key].name, 'Trạng thái': 'Lỗi',
                                     'Số mục': len(records), 'Ghi chú': 'Có lỗi khi lưu; dữ liệu đã ghi trước đó vẫn được giữ.'})
                failed = any(s.get('Trạng thái') == 'Lỗi' for s in statuses)
                note = ' '.join(str(s.get('Ghi chú') or '') for s in statuses)
                counts = statuses[0] if statuses else {}
                _update(jid, key, state='error' if failed else 'done', message=note or 'Đã xử lý nguồn',
                        collected=len(records), scanned=counts.get('scanned'),
                        kept=counts.get('kept', len(records)), expired=counts.get('expired'))
                # Publish committed inventory counts, not fetched/kept record counts.
                # A stats-read failure must not discard successfully saved source data.
                try:
                    inventory = database.dashboard_stats()
                except Exception:
                    inventory = None
                with _lock:
                    job = _jobs[jid]
                    job['inventory'] = inventory
                    job['completed'] += 1
                    job['n_records'] += len(records)
                    job['result']['status'].extend(statuses)
                    job['result']['n_records'] = job['n_records']
                    job['result']['saved'] = dict(totals)
        with _lock:
            _jobs[jid]['state'] = 'done'
            _jobs[jid]['finished_at'] = time.time()
    except Exception:
        with _lock:
            _jobs[jid]['state'] = 'error'
            _jobs[jid]['error'] = 'Lượt thu thập bị gián đoạn. Dữ liệu đã lưu không bị xóa; hãy thử lại.'


AUTO_COOLDOWN_SECONDS = 30 * 60


def bootstrap_empty():
    """Automatic first scan, guarded by the real shared inventory and durable cooldown.

    BEGIN IMMEDIATE serializes claims across tabs/requests and service processes.
    Job execution/status retain the existing single-process deployment contract.
    A restart does not reset the cooldown or discard committed activities.
    """
    with _lock:
        with database.transaction() as conn:
            conn.execute('BEGIN IMMEDIATE')
            conn.execute('''CREATE TABLE IF NOT EXISTS AutoCollectionGuard (
                singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
                attempted_at REAL NOT NULL, job_id TEXT
            )''')
            count = conn.execute('SELECT COUNT(*) FROM Activities').fetchone()[0]
            if count:
                return {'state': 'has_activities', 'activity_count': count}
            now = time.time()
            row = conn.execute('SELECT attempted_at, job_id FROM AutoCollectionGuard WHERE singleton = 1').fetchone()
            previous = snapshot(row['job_id']) if row and row['job_id'] else None
            # A long-running job must be resumed, not replaced when its cooldown expires.
            active = snapshot(_active) if _active else None
            if active and active['state'] == 'running':
                job = active
            elif row and now < row['attempted_at'] + AUTO_COOLDOWN_SECONDS:
                return {'state': 'cooldown', 'retry_at': row['attempted_at'] + AUTO_COOLDOWN_SECONDS,
                        'job': previous}
            else:
                job = start()
            conn.execute('''INSERT INTO AutoCollectionGuard(singleton, attempted_at, job_id) VALUES(1, ?, ?)
                ON CONFLICT(singleton) DO UPDATE SET attempted_at=excluded.attempted_at, job_id=excluded.job_id''',
                         (now, job['id']))
            return {'state': 'running', 'job': job, 'retry_at': now + AUTO_COOLDOWN_SECONDS}
