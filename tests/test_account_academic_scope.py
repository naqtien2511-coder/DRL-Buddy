"""Real API/session/SQLite isolation. All data synthetic and temp-directory only."""
import json
import os
import sqlite3
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from drl import auth, config, database
from drl.academic_scope import academic_owner, current_owner
from drl.storage import initialize_storage


@pytest.fixture
def accounts(tmp_path, monkeypatch):
    path = tmp_path / 'owned.sqlite'
    monkeypatch.setattr(config, 'DB_PATH', path)
    initialize_storage()
    a = auth.create_user('scope_alice', 'fixture-password', 'Alice Fixture')
    b = auth.create_user('scope_bob', 'fixture-password', 'Bob Fixture')
    clients = []
    for user in (a, b):
        c = TestClient(app)
        c.cookies.set('drl_session', auth.create_session(user['id']))
        clients.append(c)
    yield path, (a, b), clients
    for c in clients:
        c.close()


def packet(name, score, sid='SAME_STUDENT'):
    return {'sync_source': 'HCMUS_CHROME_EXTENSION_V1', 'student_profile': {
        'student_id': sid, 'semester': 'HK1_TEST', 'full_name': name,
        'faculty': name + ' faculty', 'current_total_score': score,
    }, 'drl_progress': [{'criterion_code': 'TC_1', 'current_score': score / 10, 'max_score': 20}],
        'timetable': [{'course_code': name, 'course_name': name + ' class', 'day_of_week': 'Monday',
                       'start_time': '08:00', 'end_time': '09:00'}]}


def sync(c, name, score, **kw):
    result = c.post('/api/v1/sync', json={'payload': packet(name, score, **kw)})
    assert result.status_code == 200, result.text
    assert result.json()['ok'], result.text


def test_same_student_two_accounts_restore_independently_after_new_login_and_process(accounts):
    path, users, (a, b) = accounts
    # Unassigned historical data is NOT used as an account profile, even same SID.
    database.upsert_profile({'student_id': 'SAME_STUDENT', 'semester': 'HK1_TEST', 'full_name': 'Legacy private name', 'current_total_score': 99})
    assert a.get('/api/v1/profile').json()['profile'] == {}
    assert b.get('/api/v1/profile').json()['profile'] == {}
    sync(a, 'Alice Academic', 50)
    sync(b, 'Bob Academic', 20)
    for c, name, score in ((a, 'Alice Academic', 50), (b, 'Bob Academic', 20)):
        d = c.get('/api/v1/dashboard').json()
        assert d['profile']['full_name'] == name
        assert d['profile']['current_total_score'] == score
        assert d['sync_status']['count'] == 1
        assert d['stats']['n_schedule'] == 1
        assert c.get('/api/v1/schedule').json()['items'][0]['course_code'] == name
        assert 'owner_key' not in json.dumps(d)
        assert ('Bob Academic' if c is a else 'Alice Academic') not in json.dumps(d)
    token = a.cookies.get('drl_session')
    initialize_storage()  # Idempotent migration does not lose private records.
    env = {**os.environ, 'SMART_DRL_DB': str(path), 'FIXTURE_TOKEN': token}
    code = "from fastapi.testclient import TestClient;from backend.main import app;from drl.storage import initialize_storage;import os,json;initialize_storage();c=TestClient(app);c.cookies.set('drl_session',os.environ['FIXTURE_TOKEN']);print(json.dumps(c.get('/api/v1/dashboard').json()))"
    d = json.loads(subprocess.check_output([sys.executable, '-c', code], env=env, text=True))
    assert d['profile']['full_name'] == 'Alice Academic'
    assert d['sync_status']['count'] == 1
    assert a.post('/api/v1/auth/logout').status_code == 200
    assert a.get('/api/v1/profile').json()['profile'] == {}
    assert a.post('/api/v1/auth/login', json={'username': 'scope_alice', 'password': 'fixture-password'}).status_code == 200
    assert a.get('/api/v1/profile').json()['profile']['current_total_score'] == 50
    assert database.latest_profile()['full_name'] == 'Legacy private name'


def test_schedule_idor_goals_completion_and_resync_do_not_cross_accounts(accounts):
    _, users, (a, b) = accounts
    sync(a, 'Alice', 50)
    sync(b, 'Bob', 20)
    aid = database.insert_activity({'title': 'Shared public workshop', 'criterion_code': 'TC_1', 'is_demo': 0})
    assert a.post(f'/api/v1/activities/{aid}', json={'done': True}).status_code == 200
    assert b.get('/api/v1/activities').json()['items'][0]['done'] is False
    assert a.get('/api/v1/dashboard').json()['stats']['n_completed'] == 1
    assert b.get('/api/v1/dashboard').json()['stats']['n_completed'] == 0
    assert b.post(f'/api/v1/activities/{aid}', json={'done': True}).status_code == 200  # Same SID and activity is allowed.
    assert a.post(f'/api/v1/activities/{aid}', json={'done': False}).status_code == 200
    assert b.get('/api/v1/dashboard').json()['stats']['n_completed'] == 1
    schedule_id = a.get('/api/v1/schedule').json()['items'][0]['id']
    assert b.patch(f'/api/v1/schedule/{schedule_id}', json={'updates': {'course_name': 'HIJACK'}}).status_code == 404
    assert b.delete(f'/api/v1/schedule/{schedule_id}').status_code == 404
    assert a.get('/api/v1/schedule').json()['items'][0]['course_name'] == 'Alice class'
    assert a.patch('/api/v1/profile/target', json={'student_id': 'SAME_STUDENT', 'semester': 'HK1_TEST', 'target_score': 85}).status_code == 200
    assert b.get('/api/v1/profile').json()['profile']['target_score'] == 90
    sync(a, 'Alice new', 0)
    assert a.get('/api/v1/profile').json()['profile']['current_total_score'] == 0
    assert a.get('/api/v1/profile').json()['profile']['target_score'] == 85
    assert b.get('/api/v1/profile').json()['profile']['current_total_score'] == 20
    assert b.get('/api/v1/schedule').json()['items'][0]['course_code'] == 'Bob'
    with academic_owner(f"user:{users[0]['id']}"):
        assert database.get_criterion_progress('SAME_STUDENT', 'HK1_TEST').iloc[0]['current_score'] == 0
    with academic_owner(f"user:{users[1]['id']}"):
        assert database.get_criterion_progress('SAME_STUDENT', 'HK1_TEST').iloc[0]['current_score'] == 2


def test_guest_cookies_are_separate_and_not_auto_claimed_by_login(accounts):
    _, _, _ = accounts
    a, b = TestClient(app), TestClient(app)
    sync(a, 'Guest private', 30)
    assert a.cookies.get('drl_guest_scope')
    assert b.get('/api/v1/profile').json()['profile'] == {}
    assert a.get('/api/v1/profile').json()['profile']['full_name'] == 'Guest private'
    assert a.post('/api/v1/auth/login', json={'username': 'scope_alice', 'password': 'fixture-password'}).status_code == 200
    assert a.get('/api/v1/profile').json()['profile'] == {}, 'No implicit guest ownership claim'
    sync(a, 'Alice new import', 40)
    assert a.get('/api/v1/profile').json()['profile']['full_name'] == 'Alice new import'
    headers = {'Cookie': f"drl_session=invalid-token; drl_guest_scope={a.cookies.get('drl_guest_scope')}"}
    assert a.get('/api/v1/profile', headers=headers).json()['profile']['full_name'] == 'Guest private'


def test_concurrent_accounts_do_not_share_request_scope(accounts):
    _, _, (a, b) = accounts
    sync(a, 'Alice concurrent', 45)
    sync(b, 'Bob concurrent', 15)
    def read(pair):
        c, expected = pair
        for _ in range(12):
            assert c.get('/api/v1/profile').json()['profile']['full_name'] == expected
        return True
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert all(pool.map(read, [(a, 'Alice concurrent'), (b, 'Bob concurrent')]))
    assert current_owner() == ''


def test_owner_identity_cannot_be_selected_in_payload_or_query(accounts):
    _, users, (a, b) = accounts
    sync(a, 'Alice untouched', 50, sid='ALICE_ONLY')
    data = packet('Bob own', 10, sid='ALICE_ONLY')
    data['student_profile']['owner_key'] = f"user:{users[0]['id']}"
    assert b.post('/api/v1/sync', json={'payload': data, 'owner_key': f"user:{users[0]['id']}"}).json()['ok']
    assert b.get(f"/api/v1/profile?owner_key=user:{users[0]['id']}").json()['profile']['full_name'] == 'Bob own'
    assert a.get('/api/v1/profile').json()['profile']['full_name'] == 'Alice untouched'


def test_account_deletion_removes_only_its_academic_data(accounts):
    _, users, (a, b) = accounts
    sync(a, 'Alice delete', 30)
    sync(b, 'Bob keep', 60)
    auth.delete_account(users[0]['id'], 'fixture-password')
    conn = database.get_connection()
    try:
        for table in database.ACADEMIC_TABLES:
            assert conn.execute(f'SELECT COUNT(*) FROM {table} WHERE owner_key=?', (f"user:{users[0]['id']}",)).fetchone()[0] == 0
    finally:
        conn.close()
    assert b.get('/api/v1/profile').json()['profile']['full_name'] == 'Bob keep'
    assert a.get('/api/v1/profile').json()['profile'] == {}


def test_old_schema_migration_preserves_ids_rows_and_unassigned_scope(tmp_path):
    path = tmp_path / 'legacy.sqlite'
    with sqlite3.connect(path) as c:
        c.executescript(database.SCHEMA_SQL)
        c.execute("INSERT INTO StudentProfile(id,student_id,semester,updated_at) VALUES(27,'LEGACY','OLD','2020')")
        c.execute("INSERT INTO StudentActivityDone(id,student_id,activity_id,completed_at) VALUES(7,'LEGACY',123,'2020')")
        c.execute("INSERT INTO StudentCriterionProgress(student_id,semester,criterion_code,updated_at) VALUES('LEGACY','OLD','TC_1','2020')")
    initialize_storage(path)
    initialize_storage(path)
    with sqlite3.connect(path) as c:
        assert c.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
        assert c.execute('SELECT id,student_id,owner_key FROM StudentProfile').fetchone() == (27, 'LEGACY', '')
        assert c.execute('SELECT id,student_id,owner_key FROM StudentActivityDone').fetchone() == (7, 'LEGACY', '')
    with academic_owner('user:synthetic'):
        assert database.latest_profile(path) == {}
        assert database.get_criterion_progress('LEGACY', 'OLD', path).empty
        assert database.get_completed_activities('LEGACY', path).empty


def test_private_sync_cannot_publish_names_into_shared_criteria_catalog(accounts):
    _, _, (a, b) = accounts
    database.upsert_criterion({'code': 'TC_1', 'name': 'Official public criterion', 'max_score': 20})
    data = packet('Alice private', 30)
    data['drl_progress'][0]['criterion_name'] = 'SECRET private note'
    assert a.post('/api/v1/sync', json={'payload': data}).json()['ok']
    rows = database.get_criteria()
    assert rows[rows['code'] == 'TC_1'].iloc[0]['name'] == 'Official public criterion'
    assert 'SECRET private note' not in json.dumps(b.get('/api/v1/dashboard').json())
    anonymous = TestClient(app)
    anonymous.post('/api/v1/extension/sync', json={'payload': packet('Detached guest', 5)})
    assert a.get('/api/v1/profile').json()['profile']['full_name'] == 'Alice private'
    assert b.get('/api/v1/profile').json()['profile'] == {}


def test_legacy_demo_maintenance_cannot_delete_same_sid_owned_rows(accounts):
    _, _, (a, b) = accounts
    database.upsert_profile({'student_id': 'SAME_STUDENT', 'semester': 'HK1_TEST', 'full_name': '[DEMO] Legacy'})
    sync(a, 'Alice real', 30)
    sync(b, 'Bob real', 60)
    database.purge_all_demo_data()
    database.wipe_demo_profile()
    for c, name in ((a, 'Alice real'), (b, 'Bob real')):
        assert c.get('/api/v1/profile').json()['profile']['full_name'] == name
        assert len(c.get('/api/v1/schedule').json()['items']) == 1
