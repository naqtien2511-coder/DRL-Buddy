import pytest
from fastapi.testclient import TestClient
from backend.main import app
from drl import config, database
from drl.verification import is_verified


@pytest.mark.parametrize('status,label,expected', [
    ('VERIFIED', 'POTENTIAL_DRL', True), ('ADMIN_APPROVED', 'POTENTIAL_DRL', True),
    ('RULE_CITED', 'EVENT_CANDIDATE', True), ('NONE', 'VERIFIED_DRL', True),
    ('REJECTED', 'VERIFIED_DRL', False), ('NEEDS_HUMAN_REVIEW', 'POTENTIAL_DRL', False),
])
def test_shared_definition(status, label, expected):
    assert is_verified({'verification_status': status, 'relevance_label': label}) is expected


def test_save_verified_updates_all_displays_without_relabeling(tmp_path, monkeypatch):
    db = tmp_path / 'verified.db'
    monkeypatch.setattr(config, 'DB_PATH', db)
    database.init_db(db)
    aid = database.insert_activity({'title': 'Workshop kiểm thử', 'criterion_code': 'TC_1', 'relevance_label': 'POTENTIAL_DRL'}, db)
    client = TestClient(app)
    assert client.post(f'/api/v1/activities/{aid}', json={'done': True}).status_code == 200
    assert client.post(f'/api/v1/activities/{aid}', json={'status': 'VERIFIED', 'label': 'POTENTIAL_DRL'}).status_code == 200
    d = client.get('/api/v1/dashboard').json()
    assert d['stats']['n_verified'] == d['stats']['n_completed_verified'] == 1
    rows = client.get('/api/v1/activities?label=VERIFIED_DRL').json()['items']
    assert len(rows) == 1 and rows[0]['is_verified'] is True
    assert rows[0]['label'] == 'POTENTIAL_DRL'
    assert client.post(f'/api/v1/activities/{aid}', json={'status': 'REJECTED', 'label': 'VERIFIED_DRL'}).status_code == 200
    assert client.get('/api/v1/dashboard').json()['stats']['n_verified'] == 0
    assert client.get('/api/v1/activities?label=VERIFIED_DRL').json()['items'] == []
