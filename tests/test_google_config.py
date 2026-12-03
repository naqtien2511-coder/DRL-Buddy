from fastapi.testclient import TestClient
from backend.main import app
from backend.v1 import auth


def test_environment_client_is_ready_without_database_and_cannot_be_overwritten(monkeypatch):
    client_id = '123-fixture.apps.googleusercontent.com'
    monkeypatch.setenv('GOOGLE_CLIENT_ID', client_id)
    def no_db(*args, **kwargs):
        raise AssertionError('Environment config must not require SQLite')
    monkeypatch.setattr(auth.auth_mod, 'get_setting', no_db)
    monkeypatch.setattr(auth.auth_mod, 'set_setting', no_db)
    c = TestClient(app)
    assert c.get('/api/v1/auth/config').json() == {'google_client_id': client_id, 'google_ready': True}
    assert c.post('/api/v1/auth/google-config', json={'client_id': client_id}).status_code == 200
    assert c.post('/api/v1/auth/google-config', json={'client_id': '456-other.apps.googleusercontent.com'}).status_code == 409


def test_fallback_to_database_and_no_false_readiness(monkeypatch):
    monkeypatch.delenv('GOOGLE_CLIENT_ID', raising=False)
    store = {}
    monkeypatch.setattr(auth.auth_mod, 'get_setting', lambda key: store.get(key, ''))
    monkeypatch.setattr(auth.auth_mod, 'set_setting', lambda key, value: store.update({key: value}))
    c = TestClient(app)
    assert c.get('/api/v1/auth/config').json()['google_ready'] is False
    cid = '123-fixture.apps.googleusercontent.com'
    assert c.post('/api/v1/auth/google-config', json={'client_id': cid}).status_code == 200
    assert c.get('/api/v1/auth/config').json()['google_client_id'] == cid


def test_google_token_audience_checked_against_environment(monkeypatch):
    from types import SimpleNamespace
    monkeypatch.setenv('GOOGLE_CLIENT_ID', '123-env.apps.googleusercontent.com')
    monkeypatch.setattr(auth.auth_mod, 'get_setting', lambda key: '456-old.apps.googleusercontent.com')
    monkeypatch.setattr(auth._requests, 'get', lambda *a, **kw: SimpleNamespace(status_code=200, json=lambda: {'sub': 'fake-user', 'aud': '456-old.apps.googleusercontent.com'}))
    r = TestClient(app).post('/api/v1/auth/google', json={'credential': 'test-token-for-audience-check-1234567890'})
    assert r.status_code == 400
    assert r.json()['detail'] == 'Client ID không khớp cấu hình.'
