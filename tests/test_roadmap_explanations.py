from copy import deepcopy
from fastapi.testclient import TestClient
from backend.main import app
from backend.roadmap_explain import explain_activity
from backend.v1 import roadmap
from drl import config, optimization_problem as op


def fixture_result():
    params = {**config.COST_PARAMS_DEFAULT, 'lambda_time': 1.0, 'lambda_distance': .5}
    candidate = op.enrich_cost({'id': 17, 'expected_score': 4, 'duration_minutes': 510, 'campus': 'NVC', '_difficulty': 2}, params)
    net = op.net_greedy_selection([candidate], {}, params)
    return dict(params=params, candidates_enriched=[candidate], net_selection=net)


def test_explanation_does_not_mutate_solver_result():
    result = fixture_result()
    original = deepcopy(result)
    explanation = explain_activity({'id': 17}, result)
    assert explanation['net_selected'] is False
    assert explanation['net_value'] < 0
    assert explanation['net_rejection_reasons']
    assert explanation['cost_points'] == sum(explanation[k] for k in ('time_points', 'distance_points', 'difficulty_points'))
    assert explanation['gross_score'] - explanation['cost_points'] == explanation['net_value']
    assert result == original


def test_positive_net_selection_explained():
    result = fixture_result()
    result['params']['lambda_time'] = 0
    result['params']['lambda_distance'] = 0
    candidate = op.enrich_cost({'id': 18, 'expected_score': 4, 'duration_minutes': 60, 'campus': 'NVC', '_difficulty': 2}, result['params'])
    result['candidates_enriched'] = [candidate]
    result['net_selection'] = op.net_greedy_selection([candidate], {}, result['params'])
    e = explain_activity({'id': 18}, result)
    assert e['net_selected'] is True
    assert e['net_rejection_reasons'] == []
    assert explain_activity({'id': -1}, result) is None


def test_api_enrichment_preserves_existing_output(monkeypatch):
    result = fixture_result()
    activity = {'id': 17, 'title': 'Hoạt động kiểm thử', 'expected_score': 4, **result['candidates_enriched'][0]}
    result.update(problem={'name_vi': 'Test'}, cost_summary={}, comparison={}, route_activities=[activity], excluded_conflicts=[])
    original = deepcopy(result)
    monkeypatch.setattr(roadmap.op, 'solve_optimization', lambda **kwargs: result)
    response = TestClient(app).post('/api/v1/roadmap/optimize', json={})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body['route'][0]['cost_points'] == activity['cost_points']
    assert body['route'][0]['explanation']['basis'] == 'gross'
    assert body['net_selection']['n'] == original['net_selection']['n']
    assert result == original
