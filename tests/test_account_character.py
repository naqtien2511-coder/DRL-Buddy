"""Account-scoped avatar recipes; all writes isolated in a temporary SQLite DB."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from drl import auth
from drl.characters import CATALOG, DEFAULT_CHARACTER


@pytest.fixture
def clients(tmp_path, monkeypatch):
    monkeypatch.setattr(auth.config, 'DB_PATH', tmp_path / 'characters.sqlite')
    auth.init_auth()
    first = auth.create_user('avatar_one', 'fixture-password')
    second = auth.create_user('avatar_two', 'fixture-password')
    a, b = TestClient(app), TestClient(app)
    a.cookies.set('drl_session', auth.create_session(first['id']))
    b.cookies.set('drl_session', auth.create_session(second['id']))
    return a, b, first, second


def test_account_scoped_cross_session_persistence_and_no_profile_mutation(clients):
    a, b, first, second = clients
    recipe = {**DEFAULT_CHARACTER, 'hair': 'curls', 'shirt': 'violet'}
    saved = a.put('/api/v1/auth/character', json={'character': recipe})
    assert saved.status_code == 200
    assert saved.json()['user']['character'] == recipe
    assert 'avatar_config' not in saved.json()['user']
    assert b.get('/api/v1/auth/me').json()['user']['character'] is None
    assert saved.json()['user']['display_name'] == first['display_name']
    assert saved.json()['user']['email'] == first['email']
    assert 'password_hash' not in saved.json()['user']
    # A fresh cookie/session sees the server recipe, with no browser local storage.
    other = TestClient(app)
    other.cookies.set('drl_session', auth.create_session(first['id']))
    assert other.get('/api/v1/auth/me').json()['user']['character'] == recipe
    whale = {**recipe, 'kind': 'whale', 'whale_color': 'rose'}
    assert other.put('/api/v1/auth/character', json={'character': whale}).status_code == 200
    assert a.get('/api/v1/auth/me').json()['user']['character'] == whale
    # Avatar/name changes do not overwrite one another.
    auth.update_profile(first['id'], display_name='New name')
    assert auth.user_by_id(first['id'])['character'] == whale


@pytest.mark.parametrize('change', [
    {'skin': '<script>alert(1)</script>'}, {'hair': 'https://evil.test/x.svg'},
    {'user_id': 2}, {'version': 2}, {'version': True}, {'kind': 'svg'},
    {'shirt': {'fill': 'red'}}, {'skin': None}, {'background': 'x' * 10000},
])
def test_invalid_recipe_never_overwrites_saved_character(clients, change):
    a, _, first, _ = clients
    auth.update_character(first['id'], DEFAULT_CHARACTER)
    result = a.put('/api/v1/auth/character', json={'character': {**DEFAULT_CHARACTER, **change}})
    assert result.status_code in (400, 422)
    assert auth.user_by_id(first['id'])['character'] == DEFAULT_CHARACTER


def test_authentication_and_reject_client_account_id(clients):
    a, b, first, second = clients
    assert TestClient(app).put('/api/v1/auth/character', json={'character': DEFAULT_CHARACTER}).status_code == 401
    assert a.put('/api/v1/auth/character', json={'character': DEFAULT_CHARACTER, 'user_id': second['id']}).status_code == 422
    auth.revoke_token(a.cookies.get('drl_session'))
    assert a.put('/api/v1/auth/character', json={'character': DEFAULT_CHARACTER}).status_code == 401


def test_every_catalog_choice_and_defaults(clients):
    a, _, _, _ = clients
    assert a.put('/api/v1/auth/character', json={'character': {'version': 1}}).json()['user']['character'] == DEFAULT_CHARACTER
    for key, choices in CATALOG.items():
        for choice in choices:
            result = a.put('/api/v1/auth/character', json={'character': {**DEFAULT_CHARACTER, key: choice}})
            assert result.status_code == 200
            assert result.json()['user']['character'][key] == choice


def test_additive_migration_preserves_existing_sessions(clients):
    a, _, first, _ = clients
    # Simulate the pre-character schema, preserving the actual fixture account/session.
    with auth._conn() as conn:
        conn.execute('ALTER TABLE users DROP COLUMN avatar_config')
    auth.init_auth()
    auth.init_auth()
    current = a.get('/api/v1/auth/me').json()['user']
    assert current['id'] == first['id']
    assert current['character'] is None
    assert current['has_password'] is True
    assert auth.authenticate('avatar_one', 'fixture-password')['id'] == first['id']
    with auth._conn() as conn:
        conn.execute('UPDATE users SET avatar_config=? WHERE id=?', ('{"kind":"malformed"}', first['id']))
    assert a.get('/api/v1/auth/me').json()['user']['character'] is None


def test_frontend_and_server_recipe_ids_match():
    if not shutil.which('node'):
        pytest.skip('Node is only required for the frontend catalog parity check')
    module = (Path(__file__).parents[1] / 'frontend/src/components/characterCatalog.js').as_uri()
    script = f"import {{CHARACTER_OPTIONS}} from '{module}'; console.log(JSON.stringify(Object.fromEntries(Object.entries(CHARACTER_OPTIONS).map(([k,v])=>[k,v.map(x=>x[0])]))));"
    actual = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], text=True))
    assert actual == CATALOG
