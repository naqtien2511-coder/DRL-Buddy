import threading
import time
from types import SimpleNamespace

import pandas as pd
import pytest
import requests
from fastapi.testclient import TestClient
from backend import crawl_jobs as jobs
from backend.main import app
from drl import crawler


def test_quick_network_budget(monkeypatch):
    observed = []
    monkeypatch.setattr(requests.Session, 'request', lambda self, method, url, **kw: observed.append(kw['timeout']))
    with jobs.QuickSession(budget=30) as session:
        session.get('https://example.test', timeout=25)
        assert observed == [(4, 12)]
        session.deadline = time.monotonic() - 1
        with pytest.raises(requests.Timeout):
            session.get('https://example.test')
    assert len(observed) == 1


def test_job_single_flight_two_workers_partial_save_and_resume(monkeypatch):
    monkeypatch.setattr(jobs, '_jobs', {})
    monkeypatch.setattr(jobs, '_active', None)
    monkeypatch.setattr(crawler, 'ALL_SOURCES', {k: SimpleNamespace(name=k) for k in ('one', 'two', 'three')})
    monkeypatch.setattr(jobs.database, 'query_df', lambda *a: pd.DataFrame({'url': ['https://example.test/known']}))
    gate = threading.Event()
    two_active = threading.Event()
    count_lock = threading.Lock()
    counts = {'active': 0, 'peak': 0}
    saves = []
    monkeypatch.setattr(jobs.database, 'dashboard_stats', lambda: {'n_posts': len(saves), 'n_activities': len(saves)})

    def fake_fetch(source_keys, max_pages, per_page, known_urls, session, progress):
        key = source_keys[0]
        assert max_pages == 1 and per_page == 10
        assert 'https://example.test/known' in known_urls
        with count_lock:
            counts['active'] += 1
            counts['peak'] = max(counts['peak'], counts['active'])
            if counts['active'] == 2:
                two_active.set()
        assert gate.wait(5)
        progress('Đang đọc bài kiểm thử')
        with count_lock:
            counts['active'] -= 1
        return ([{'url': 'https://example.test/known'}, {'url': f'https://example.test/{key}'}],
                [{'Nguồn': key, 'Trạng thái': 'Lỗi' if key == 'two' else 'OK', 'Số mục': 2}])

    monkeypatch.setattr(crawler, 'crawl_to_records', fake_fetch)
    monkeypatch.setattr(crawler, 'save_crawled_posts', lambda records, **kw: saves.append(records) or {'n_posts': len(records)})
    client = TestClient(app)
    first = client.post('/api/v1/crawler/jobs').json()
    assert two_active.wait(5)
    second = client.post('/api/v1/crawler/jobs').json()
    assert first['id'] == second['id']
    assert client.get(f"/api/v1/crawler/jobs/{first['id']}").status_code == 200
    gate.set()
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        result = jobs.snapshot(first['id'])
        if result['state'] != 'running':
            break
        threading.Event().wait(.01)
    assert result['state'] == 'done'
    assert result['completed'] == result['total'] == 3
    assert result['result']['saved']['n_posts'] == 3
    assert result['inventory'] == {'n_posts': 3, 'n_activities': 3}
    assert counts['peak'] == 2
    assert len(saves) == 3 and all(len(batch) == 1 for batch in saves)
    assert next(s for s in result['sources'] if s['key'] == 'two')['state'] == 'error'
    assert client.get('/api/v1/crawler/jobs/missing').status_code == 404


def test_math_quick_scan_skips_saved_details(monkeypatch):
    from drl.math_crawler import MathNewsSource, MATH_SOURCES
    monkeypatch.setattr(crawler.time, 'sleep', lambda _: None)
    key, name, url = MATH_SOURCES[0]
    adapter = MathNewsSource(key, name, url)
    target = url + '/123-known'
    calls = []
    class Session:
        def get(self, value, **kw):
            calls.append(value)
            return SimpleNamespace(content=f'<table class="category"><tr><td><a href="{target}">Workshop</a></td></tr></table>'.encode(), raise_for_status=lambda: None)
    result = adapter.fetch(max_pages=1, per_page=10, known_urls={target}, session=Session())
    assert result.n == 0
    assert calls == [url]


def test_structured_filter_counts_and_spacing(monkeypatch):
    posts = [crawler.CrawledPost('fake', 'Fake', 'https://example.test', str(i), str(i), 'content', f'https://example.test/{i}') for i in range(10)]
    adapter = SimpleNamespace(fetch=lambda **kwargs: crawler.CrawlResult('fake', 'Fake', True, posts, 'Đọc 10 bài.'))
    monkeypatch.setattr(crawler, 'ALL_SOURCES', {'fake': adapter})
    monkeypatch.setattr(crawler, 'is_activity_like', lambda title, content: int(title) < 9)
    monkeypatch.setattr(crawler, 'is_upcoming', lambda record: int(record['title']) == 0)
    monkeypatch.setattr(crawler.time, 'sleep', lambda _: None)
    records, statuses = crawler.crawl_to_records(source_keys=['fake'])
    row = statuses[0]
    assert len(records) == row['kept'] == 1
    assert row['scanned'] == 10 and row['expired'] == 8
    assert '.Giữ' not in row['Ghi chú'] and '.Bỏ' not in row['Ghi chú']


def test_sources_api_distinguishes_saved_and_supported(tmp_path, monkeypatch):
    from drl import config, database
    monkeypatch.setattr(config, 'DB_PATH', tmp_path / 'sources.db')
    database.init_db()
    data = TestClient(app).get('/api/v1/crawler/sources').json()
    assert len(data['supported_sources']) == len(crawler.ALL_SOURCES) == 8
    assert len(data['sources']) == 4
    assert {s['source_type'] for s in data['sources']} == {'math_faculty_html','math_research_html','math_youth_rss','library_news_html'}


def test_inventory_read_failure_keeps_successful_scan(monkeypatch):
    monkeypatch.setattr(jobs, '_jobs', {'fixture': {
        'state': 'running', 'sources': [{'key': 'one'}], 'completed': 0, 'n_records': 0,
        'result': {'status': [], 'saved': {}, 'n_records': 0},
    }})
    monkeypatch.setattr(crawler, 'ALL_SOURCES', {'one': SimpleNamespace(name='one')})
    monkeypatch.setattr(jobs.database, 'query_df', lambda *a: pd.DataFrame({'url': []}))
    monkeypatch.setattr(crawler, 'crawl_to_records', lambda **kw: ([], [{'Trạng thái': 'OK'}]))
    def unavailable():
        raise RuntimeError('Temporary summary read failure')
    monkeypatch.setattr(jobs.database, 'dashboard_stats', unavailable)
    jobs._run('fixture')
    result = jobs.snapshot('fixture')
    assert result['state'] == 'done'
    assert result['completed'] == 1 and result['inventory'] is None


def test_quick_read_retries_once_and_reports_progress(monkeypatch):
    calls, notes = [], []
    def request(self, method, url, **kwargs):
        calls.append(kwargs['timeout'])
        if len(calls) == 1:
            raise requests.ReadTimeout('slow source')
        return 'ok'
    monkeypatch.setattr(requests.Session, 'request', request)
    with jobs.QuickSession(on_retry=notes.append) as session:
        assert session.get('https://school.test') == 'ok'
    assert calls == [(4, 12), (4, 12)] and len(notes) == 1


@pytest.mark.parametrize('method,budget,expected', [('GET', 40, 2), ('POST', 40, 1), ('GET', 3, 1)])
def test_quick_retry_is_bounded_and_only_for_safe_reads(monkeypatch, method, budget, expected):
    calls = []
    def request(self, *args, **kwargs):
        calls.append(kwargs['timeout'])
        raise requests.ConnectionError('unreachable')
    monkeypatch.setattr(requests.Session, 'request', request)
    with jobs.QuickSession(budget=budget) as session:
        with pytest.raises(requests.ConnectionError):
            session.request(method, 'https://school.test')
    assert len(calls) == expected
    assert all(connect <= min(4,budget) and read <= min(12,budget) for connect,read in calls)
