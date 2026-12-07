"""Isolated SQLite/API fixtures; never touches the live shared profile."""
import math
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
from backend.schemas import ProfileTargetIn
from backend.v1 import profile as routes
from drl import database, config


@pytest.fixture
def db(tmp_path, monkeypatch):
    path = tmp_path / 'goal.sqlite'
    monkeypatch.setattr(config,'DB_PATH',path)
    database.init_db(path)
    return path


def seed(db, student='fixture-student', semester='fixture-semester'):
    database.upsert_profile(dict(student_id=student, semester=semester, full_name='Fixture Only',
        faculty='Test Faculty', current_total_score=43.5, target_score=0,
        score_type='OFFICIAL', has_detailed_criteria=True), db)
    return database.get_profile(student, semester, db)


def test_target_only_update_preserves_all_other_fields(db):
    old = seed(db)
    other = seed(db, student='other-fixture')
    new = database.update_profile_target(old['student_id'], old['semester'], 90, db)
    assert new['target_score'] == 90
    for key in old.keys() - {'target_score', 'updated_at'}:
        assert new[key] == old[key], key
    assert database.get_profile('other-fixture', old['semester'], db) == other
    assert database.update_profile_target('missing', old['semester'], 80, db) == {}
    assert database.update_profile_target(old['student_id'], 'missing-semester', 80, db) == {}
    assert database.get_profile(old['student_id'], old['semester'], db)['target_score'] == 90


@pytest.mark.parametrize('value', [0, -1, 100.01, math.inf, -math.inf, math.nan])
def test_invalid_targets_never_write(db, value):
    old = seed(db)
    with pytest.raises((ValueError, ValidationError)):
        database.update_profile_target(old['student_id'], old['semester'], value, db)
    with pytest.raises(ValidationError):
        ProfileTargetIn(student_id=old['student_id'], semester=old['semester'], target_score=value)
    assert database.get_profile(old['student_id'], old['semester'], db) == old


def test_target_route_validation_conflict_and_roundtrip(db, monkeypatch):
    original = database.update_profile_target
    monkeypatch.setattr(routes.database, 'update_profile_target', lambda sid, sem, target: original(sid, sem, target, db))
    app = FastAPI()
    app.include_router(routes.router, prefix='/api/v1')
    client = TestClient(app)
    body = dict(student_id='fixture-student', semester='fixture-semester', target_score=80)
    assert client.patch('/api/v1/profile/target', json=body).status_code == 409
    old = seed(db)
    for target in [None, '', 0, -1, 101]:
        assert client.patch('/api/v1/profile/target', json={**body, 'target_score': target}).status_code == 422
    assert client.patch('/api/v1/profile/target', json={'target_score': 80}).status_code == 422
    for target in [80, 90, 88.5, 100]:
        response = client.patch('/api/v1/profile/target', json={**body, 'target_score': target})
        assert response.status_code == 200
        profile = response.json()['profile']
        assert profile['target_score'] == target
        assert profile['current_total_score'] == old['current_total_score']
        assert profile['has_detailed_criteria'] == old['has_detailed_criteria']
