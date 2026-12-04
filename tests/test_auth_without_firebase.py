"""Retire external auth without deleting users, cookies or account data."""
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.v1 import auth
from drl import auth as users


@pytest.fixture
def isolated_auth(tmp_path, monkeypatch):
    monkeypatch.setattr(users.config, 'DB_PATH', tmp_path / 'auth_test.sqlite')
    users.init_auth()
    monkeypatch.setenv('GOOGLE_CLIENT_ID', '123-test.apps.googleusercontent.com')
    return TestClient(app)


def token_response(monkeypatch, verified=True):
    monkeypatch.setattr(auth._requests, 'get', lambda *a, **kw: SimpleNamespace(
        status_code=200,
        json=lambda: {'sub': 'real-google-subject', 'aud': '123-test.apps.googleusercontent.com',
                      'email': 'migration@example.test', 'email_verified': verified, 'name': 'Google name'}))


def test_retired_endpoints_not_in_schema_and_reject_tokens(isolated_auth):
    client = isolated_auth
    paths = client.get('/api/v1/openapi.json').json()['paths']
    assert not any('firebase' in path for path in paths)
    assert client.get('/api/v1/auth/firebase-config').status_code == 404
    assert client.post('/api/v1/auth/firebase-config', json={'api_key': 'old-config'}).status_code in (404, 405)
    assert client.post('/api/v1/auth/firebase', json={'credential': 'old-token-must-no-longer-be-accepted'}).status_code in (404, 405)


def test_legacy_session_can_set_first_password_without_recreating_user(isolated_auth):
    client = isolated_auth
    old = users.login_or_register_google('fb_legacy_uid', 'migration@example.test', 'Original name')
    session = users.create_session(old['id'])
    client.cookies.set('drl_session', session)
    current = client.get('/api/v1/auth/me').json()['user']
    assert current['id'] == old['id']
    assert current['has_password'] is False
    assert current['google_linked'] is False  # Not a real Google subject.
    assert client.post('/api/v1/auth/set-password', json={'password': 'new-local-password'}).status_code == 200
    assert client.get('/api/v1/auth/me').json()['user']['has_password'] is True
    assert client.post('/api/v1/auth/set-password', json={'password': 'overwrite-not-allowed'}).status_code == 400
    client.post('/api/v1/auth/logout')
    result = client.post('/api/v1/auth/login', json={'username': old['username'], 'password': 'new-local-password'})
    assert result.status_code == 200
    assert result.json()['user']['id'] == old['id']
    assert result.json()['user']['display_name'] == 'Original name'


def test_first_password_requires_current_session(isolated_auth):
    assert isolated_auth.post('/api/v1/auth/set-password', json={'password': 'fixture-password'}).status_code == 401


def test_verified_google_can_reuse_legacy_identity_by_matching_email(isolated_auth, monkeypatch):
    old = users.login_or_register_google('fb_legacy_uid', 'migration@example.test', 'Original name')
    token_response(monkeypatch)
    result = isolated_auth.post('/api/v1/auth/google', json={'credential': 'fixture-valid-google-token-not-real'})
    assert result.status_code == 200
    user = result.json()['user']
    assert user['id'] == old['id']
    assert user['username'] == old['username']
    assert user['display_name'] == old['display_name']
    assert user['google_linked'] is True
    assert user['has_password'] is False
    assert isolated_auth.get('/api/v1/auth/me').json()['user']['id'] == old['id']


def test_unverified_google_cannot_claim_legacy_identity(isolated_auth, monkeypatch):
    old = users.login_or_register_google('fb_legacy_uid', 'migration@example.test', 'Original name')
    token_response(monkeypatch, False)
    result = isolated_auth.post('/api/v1/auth/google', json={'credential': 'fixture-unverified-google-token-not-real'})
    assert result.status_code == 400
    assert isolated_auth.get('/api/v1/auth/me').json()['user'] is None
    assert users.user_by_id(old['id'])['google_linked'] is False


def test_local_registration_and_password_change_still_work(isolated_auth):
    client = isolated_auth
    registered = client.post('/api/v1/auth/register', json={'username': 'fixture_user', 'password': 'fixture-password', 'display_name': 'Test user', 'email': 'local@example.test'})
    assert registered.status_code == 200
    assert registered.json()['user']['has_password'] is True
    assert client.post('/api/v1/auth/password', json={'old_password': 'wrong-password', 'new_password': 'new-password'}).status_code == 400
    assert client.post('/api/v1/auth/password', json={'old_password': 'fixture-password', 'new_password': 'new-password'}).status_code == 200


def test_google_linked_email_readonly_but_display_name_editable(isolated_auth, monkeypatch):
    token_response(monkeypatch)
    signed = isolated_auth.post('/api/v1/auth/google', json={'credential': 'fixture-valid-google-token-not-real'})
    user = signed.json()['user']
    changed = isolated_auth.put('/api/v1/auth/profile', json={'email': 'other@example.test', 'display_name': 'Must not save'})
    assert changed.status_code == 400
    unchanged = isolated_auth.get('/api/v1/auth/me').json()['user']
    assert unchanged['email'] == user['email']
    assert unchanged['display_name'] == user['display_name']
    allowed = isolated_auth.put('/api/v1/auth/profile', json={'email': user['email'], 'display_name': 'Updated display'})
    assert allowed.status_code == 200
    assert allowed.json()['user']['display_name'] == 'Updated display'


def test_local_email_still_editable(isolated_auth):
    isolated_auth.post('/api/v1/auth/register', json={'username': 'fixture_user', 'password': 'fixture-password', 'display_name': 'Test user', 'email': 'local@example.test'})
    result = isolated_auth.put('/api/v1/auth/profile', json={'email': 'updated@example.test'})
    assert result.status_code == 200
    assert result.json()['user']['email'] == 'updated@example.test'
