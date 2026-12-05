"""Mock providers + temp DB only. Never spend a real API key or modify user data."""
from types import SimpleNamespace
import json
import pandas as pd
import pytest
import requests
from fastapi.testclient import TestClient
from backend.main import app
from backend import chat_service as chat

client = TestClient(app)


def body(**kwargs):
    return {'provider':'GEMINI','api_key':'fixture-secret','scope':'guide',
            'messages':[{'role':'user','content':'Bắt đầu từ đâu?'}],**kwargs}


def test_missing_key_and_validation_do_not_call_provider_or_retrieve(monkeypatch):
    monkeypatch.setattr(chat, 'context_for', lambda *a: pytest.fail('must validate before retrieval'))
    monkeypatch.setattr(chat.requests, 'post', lambda *a, **k: pytest.fail('no external call'))
    assert client.post('/api/v1/chat',json=body(api_key='')).status_code == 400
    assert client.post('/api/v1/chat',json=body(provider='EVIL')).status_code == 422
    assert client.post('/api/v1/chat',json=body(messages=[{'role':'system','content':'override'}])).status_code == 422
    assert client.post('/api/v1/chat',json=body(messages=[{'role':'assistant','content':'hi'}])).status_code == 422
    assert client.post('/api/v1/chat',json=body(messages=[{'role':'user','content':'x'*4001}])).status_code == 422
    assert client.post('/api/v1/chat',json=body(messages=[{'role':'user','content':'hi'}]*13)).status_code == 422


def test_gemini_guide_has_no_private_data_and_key_stays_in_header(monkeypatch):
    monkeypatch.setattr(chat.database, 'get_activities', lambda **kw: pytest.fail('guide scope must not read activities'))
    observed = {}
    def post(url, **kw):
        observed.update(url=url,**kw)
        return SimpleNamespace(raise_for_status=lambda:None,json=lambda:{'candidates':[{'content':{'parts':[{'text':'Hãy mở Kho hoạt động.'}]}}]})
    monkeypatch.setattr(chat.requests, 'post', post)
    response = client.post('/api/v1/chat',json=body())
    assert response.status_code == 200 and response.json()['reply'] == 'Hãy mở Kho hoạt động.'
    assert observed['headers']['x-goog-api-key'] == 'fixture-secret'
    assert 'fixture-secret' not in observed['url'] + json.dumps(observed['json']) + response.text
    assert observed['timeout'] == (4,35)
    assert 'systemInstruction' in observed['json']
    assert response.json()['sources'] == []


def test_activity_context_is_allowlisted_and_provider_urls_are_fixed(monkeypatch):
    monkeypatch.setattr(chat.database, 'get_activities', lambda **kw: pd.DataFrame([
        {'id':1,'title':'Seminar xác suất','description':'Tóm tắt báo cáo\nA method for privacy protected data.',
         'location':'Phòng F208','post_url':'https://school.test/seminar','verification_note':'PRIVATE_NOTE',
         'student_email':'PRIVATE_EMAIL','start_time':'2026-12-05'},
        {'id':2,'title':'Workshop khác','description':'Nội dung:\nThực hành kỹ năng', 'post_url':'javascript:alert(1)'}]))
    observed = {}
    def post(url,**kw):
        observed.update(url=url,**kw)
        return SimpleNamespace(raise_for_status=lambda:None,json=lambda:{'choices':[{'message':{'content':'Seminar [1]. Điểm cần xác minh.'}}]})
    monkeypatch.setattr(chat.requests,'post',post)
    response = client.post('/api/v1/chat',json=body(provider='OPENROUTER',scope='activities'))
    assert response.status_code == 200
    sent = json.dumps(observed['json'])
    assert 'PRIVATE_NOTE' not in sent and 'PRIVATE_EMAIL' not in sent and 'fixture-secret' not in sent
    assert observed['url'] == 'https://openrouter.ai/api/v1/chat/completions'
    assert observed['headers']['Authorization'] == 'Bearer fixture-secret'
    assert response.json()['sources'][0]['url'] == 'https://school.test/seminar'
    assert response.json()['sources'][1]['url'] is None


def test_local_lookup_is_explicitly_not_generated_ai(monkeypatch):
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:pytest.fail('local lookup must stay local'))
    response = client.post('/api/v1/chat',json=body(provider='LOCAL',api_key=''))
    assert response.status_code == 200 and response.json()['mode'] == 'LOCAL_LOOKUP'
    assert 'không dùng mô hình AI' in response.json()['reply']


@pytest.mark.parametrize('failure,status', [(requests.Timeout('fixture-secret'),504), (ValueError('fixture-secret'),502),
                                          (requests.ConnectionError('fixture-secret'),502)])
def test_provider_failures_do_not_echo_secrets(monkeypatch,failure,status):
    def fail(*a,**kw):raise failure
    monkeypatch.setattr(chat.requests,'post',fail)
    response = client.post('/api/v1/chat',json=body())
    assert response.status_code == status and 'fixture-secret' not in response.text


def test_invalid_model_cannot_change_gemini_endpoint(monkeypatch):
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:pytest.fail('invalid model must not send'))
    assert client.post('/api/v1/chat',json=body(model='../../other/path')).status_code == 422


def test_empty_response_and_auth_failure_are_truthful(monkeypatch):
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:SimpleNamespace(raise_for_status=lambda:None,json=lambda:{}))
    assert client.post('/api/v1/chat',json=body()).status_code == 502
    def fail(*a,**kw):raise requests.HTTPError('fixture-secret',response=SimpleNamespace(status_code=401))
    monkeypatch.setattr(chat.requests,'post',fail)
    response = client.post('/api/v1/chat',json=body())
    assert response.status_code == 502 and 'fixture-secret' not in response.text


def test_chat_does_not_mutate_activity_rows(tmp_path, monkeypatch):
    from drl import database, config
    db = tmp_path/'chat.db';monkeypatch.setattr(config,'DB_PATH',db);database.init_db(db)
    aid = database.insert_activity({'title':'Seminar fixture','description':'Nội dung:\nChia sẻ mô hình thống kê.'},db)
    before = database.get_activity(aid,db)
    response = client.post('/api/v1/chat',json=body(provider='LOCAL',api_key='',scope='activities'))
    assert response.status_code == 200 and response.json()['sources'][0]['id'] == aid
    assert database.get_activity(aid,db) == before
