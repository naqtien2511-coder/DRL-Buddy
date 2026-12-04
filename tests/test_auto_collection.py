"""Automatic scans use a temporary inventory and mocked jobs only; no external fetches."""
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend import crawl_jobs as jobs
from drl import config, database


@pytest.fixture
def empty_inventory(tmp_path, monkeypatch):
    monkeypatch.setattr(config, 'DB_PATH', tmp_path / 'auto.db')
    database.init_db()
    monkeypatch.setattr(jobs, '_jobs', {})
    monkeypatch.setattr(jobs, '_active', None)
    started = []

    def start():
        job = {'id': f'fixture-{len(started)}', 'state': 'running', 'sources': [], 'completed': 0, 'total': 1}
        started.append(job)
        jobs._jobs[job['id']] = job
        jobs._active = job['id']
        return job.copy()

    monkeypatch.setattr(jobs, 'start', start)
    return started


def test_empty_auto_scan_concurrent_requests_resume_same_job(empty_inventory):
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(lambda _: jobs.bootstrap_empty(), range(12)))
    assert len(empty_inventory) == 1
    assert {r['job']['id'] for r in results} == {'fixture-0'}
    assert all(r['state'] == 'running' for r in results)


def test_cooldown_survives_restart_and_does_not_loop_after_zero_results(empty_inventory, monkeypatch):
    first = jobs.bootstrap_empty()
    jobs._jobs[first['job']['id']]['state'] = 'done'
    again = jobs.bootstrap_empty()
    assert again['state'] == 'cooldown' and again['job']['state'] == 'done'
    assert len(empty_inventory) == 1
    monkeypatch.setattr(jobs, '_jobs', {})
    monkeypatch.setattr(jobs, '_active', None)
    restarted = TestClient(app).post('/api/v1/crawler/bootstrap').json()
    assert restarted['state'] == 'cooldown' and restarted['job'] is None
    assert len(empty_inventory) == 1
    with database.transaction() as conn:
        conn.execute('UPDATE AutoCollectionGuard SET attempted_at = 0')
    assert jobs.bootstrap_empty()['state'] == 'running'
    assert len(empty_inventory) == 2


def test_populated_shared_inventory_never_auto_scans_even_if_filtered_empty(empty_inventory):
    database.insert_activity({'title': 'Hoạt động đã có', 'relevance_label': 'POTENTIAL_DRL'})
    client = TestClient(app)
    assert client.get('/api/v1/activities?q=khong-khop').json()['items'] == []
    result = client.post('/api/v1/crawler/bootstrap').json()
    assert result == {'state': 'has_activities', 'activity_count': 1}
    assert empty_inventory == []


def test_active_manual_scan_is_reused_and_never_expires_mid_run(empty_inventory):
    manual = jobs.start()
    with database.transaction() as conn:
        conn.execute('CREATE TABLE AutoCollectionGuard(singleton INTEGER PRIMARY KEY, attempted_at REAL, job_id TEXT)')
        conn.execute('INSERT INTO AutoCollectionGuard VALUES(1, 0, ?)', (manual['id'],))
    assert jobs.bootstrap_empty()['job']['id'] == manual['id']
    assert len(empty_inventory) == 1
