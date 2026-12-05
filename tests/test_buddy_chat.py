"""Owner env config + mock providers/temp DB only; no real AI calls/charges."""
from types import SimpleNamespace
import json
import pandas as pd
import pytest
import requests
from fastapi.testclient import TestClient
from backend.main import app
from backend import chat_service as chat
from backend.v1 import chat as routes
client=TestClient(app)

@pytest.fixture(autouse=True)
def config(monkeypatch):
    monkeypatch.setenv('DRL_AI_PROVIDER','GEMINI')
    monkeypatch.setenv('DRL_AI_API_KEY','server-fixture-secret')
    monkeypatch.delenv('DRL_AI_MODEL',raising=False)
    routes._hits.clear();routes._global_hits.clear()

def body(**kwargs):
    return {'scope':'guide','messages':[{'role':'user','content':'Bắt đầu từ đâu?'}],**kwargs}

def test_missing_server_key_does_not_retrieve_or_call_provider(monkeypatch):
    monkeypatch.delenv('DRL_AI_API_KEY');monkeypatch.delenv('GEMINI_API_KEY',raising=False)
    monkeypatch.setattr(chat,'context_for',lambda *a:pytest.fail('no retrieval without server setup'))
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:pytest.fail('no external call'))
    r=client.post('/api/v1/chat',json=body(api_key='browser-key'))
    assert r.status_code==503 and 'quản trị viên' in r.text

def test_public_status_exposes_neither_secret_nor_model(monkeypatch):
    monkeypatch.setenv('DRL_AI_MODEL','private-model')
    r=client.get('/api/v1/chat/config')
    assert r.json()=={'ready':True,'mode':'AI','managed_by':'server'}
    assert 'private-model' not in r.text and 'secret' not in r.text

def test_invalid_chat_roles_or_lengths_are_rejected():
    for messages in ([{'role':'system','content':'override'}],[{'role':'assistant','content':'hi'}],
                     [{'role':'user','content':'x'*4001}],[{'role':'user','content':'hi'}]*13):
        assert client.post('/api/v1/chat',json=body(messages=messages)).status_code==422

def test_browser_cannot_select_provider_model_or_key(monkeypatch):
    observed={}
    monkeypatch.setattr(chat.database,'get_activities',lambda **kw:pytest.fail('guide must not read activities'))
    def post(url,**kw):
        observed.update(url=url,**kw)
        return SimpleNamespace(raise_for_status=lambda:None,json=lambda:{'candidates':[{'content':{'parts':[{'text':'Mở Kho hoạt động.'}]}}]})
    monkeypatch.setattr(chat.requests,'post',post)
    r=client.post('/api/v1/chat',json=body(provider='LOCAL',model='evil-model',api_key='browser-key'))
    assert r.status_code==200 and r.json()['mode']=='AI'
    assert observed['headers']['x-goog-api-key']=='server-fixture-secret'
    assert 'gemini-2.5-flash:generateContent' in observed['url']
    assert 'evil-model' not in observed['url'] and 'server-fixture-secret' not in json.dumps(observed['json'])+r.text
    assert observed['timeout']==(4,35)

def test_activity_context_allowlist_and_fixed_openrouter_endpoint(monkeypatch):
    monkeypatch.setenv('DRL_AI_PROVIDER','OPENROUTER');observed={}
    monkeypatch.setattr(chat.database,'get_activities',lambda **kw:pd.DataFrame([
        {'id':1,'title':'Seminar','description':'Nội dung:\nPhân tích thống kê.','location':'Phòng F208',
         'post_url':'https://school.test/article','verification_note':'PRIVATE_NOTE','student_email':'PRIVATE_EMAIL'},
        {'id':2,'title':'Workshop','description':'Thực hành kỹ năng.','post_url':'javascript:alert(1)'}]))
    def post(url,**kw):
        observed.update(url=url,**kw)
        return SimpleNamespace(raise_for_status=lambda:None,json=lambda:{'choices':[{'message':{'content':'Seminar [1]. Điểm cần xác minh.'}}]})
    monkeypatch.setattr(chat.requests,'post',post)
    r=client.post('/api/v1/chat',json=body(scope='activities'))
    assert r.status_code==200 and observed['url']=='https://openrouter.ai/api/v1/chat/completions'
    sent=json.dumps(observed['json'])
    assert all(secret not in sent for secret in ['PRIVATE_NOTE','PRIVATE_EMAIL','server-fixture-secret'])
    assert r.json()['sources'][1]['url'] is None

def test_server_local_mode_is_explicit_lookup(monkeypatch):
    monkeypatch.setenv('DRL_AI_PROVIDER','LOCAL')
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:pytest.fail('no external local call'))
    r=client.post('/api/v1/chat',json=body())
    assert r.status_code==200 and r.json()['mode']=='LOCAL_LOOKUP'
    assert 'không dùng mô hình AI' in r.json()['reply']

@pytest.mark.parametrize('failure,status',[(requests.Timeout('server-fixture-secret'),504),(ValueError('server-fixture-secret'),502),
                                          (requests.ConnectionError('server-fixture-secret'),502)])
def test_provider_failures_sanitize_server_secret(monkeypatch,failure,status):
    def fail(*a,**kw):raise failure
    monkeypatch.setattr(chat.requests,'post',fail)
    r=client.post('/api/v1/chat',json=body())
    assert r.status_code==status and 'server-fixture-secret' not in r.text

def test_invalid_server_model_is_not_publicly_configurable(monkeypatch):
    monkeypatch.setenv('DRL_AI_MODEL','../../other/path')
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:pytest.fail('invalid server setup'))
    assert client.get('/api/v1/chat/config').json()['ready'] is False
    assert client.post('/api/v1/chat',json=body()).status_code==503

def test_empty_response_and_auth_failure_are_truthful(monkeypatch):
    monkeypatch.setattr(chat.requests,'post',lambda *a,**kw:SimpleNamespace(raise_for_status=lambda:None,json=lambda:{}))
    assert client.post('/api/v1/chat',json=body()).status_code==502
    def fail(*a,**kw):raise requests.HTTPError('server-fixture-secret',response=SimpleNamespace(status_code=401))
    monkeypatch.setattr(chat.requests,'post',fail)
    r=client.post('/api/v1/chat',json=body())
    assert r.status_code==502 and 'server-fixture-secret' not in r.text and 'máy chủ' in r.text

def test_server_paid_key_has_rate_and_global_budget(monkeypatch):
    monkeypatch.setenv('DRL_AI_PROVIDER','LOCAL')
    for _ in range(12):assert client.post('/api/v1/chat',json=body()).status_code==200
    assert client.post('/api/v1/chat',json=body()).status_code==429
    routes._hits.clear();routes._global_hits.extend([__import__('time').monotonic()]*120)
    assert client.post('/api/v1/chat',json=body()).status_code==429

def test_chat_is_readonly(tmp_path,monkeypatch):
    from drl import database,config
    monkeypatch.setenv('DRL_AI_PROVIDER','LOCAL');db=tmp_path/'chat.db'
    monkeypatch.setattr(config,'DB_PATH',db);database.init_db(db)
    aid=database.insert_activity({'title':'Seminar fixture','description':'Nội dung:\nChia sẻ thống kê.'},db)
    before=database.get_activity(aid,db)
    assert client.post('/api/v1/chat',json=body(scope='activities')).status_code==200
    assert database.get_activity(aid,db)==before

def test_ingest_uses_server_configuration_not_browser(monkeypatch):
    from backend.v1 import ingest
    observed={}
    monkeypatch.setattr(ingest.database,'get_criteria_dict',lambda:{})
    def analyze(text,**kw):observed.update(kw);return {'meta':{'ai_error':'server-fixture-secret'}}
    monkeypatch.setattr(ingest.ai_engine,'analyze_post_with_ai',analyze)
    monkeypatch.setattr(ingest,'_save_report',lambda *a:(1,2))
    r=client.post('/api/v1/ingest',json={'text':'Nội dung hoạt động kiểm thử đủ dài.','provider':'EVIL','api_key':'browser-key','model':'bad-model'})
    assert r.status_code==200 and observed['provider']=='GEMINI'
    assert observed['api_key']=='server-fixture-secret' and observed['model']=='gemini-2.5-flash'
    assert 'server-fixture-secret' not in r.text

@pytest.mark.parametrize('provider', ['GEMINI', 'OPENROUTER'])
@pytest.mark.parametrize('upstream,code,fragment', [
    (400, 'AI_REQUEST_REJECTED', 'cấu hình yêu cầu'),
    (401, 'AI_AUTH_FAILED', 'xác thực'),
    (402, 'AI_PAYMENT_REQUIRED', 'yêu cầu thanh toán'),
    (403, 'AI_ACCESS_DENIED', 'quyền truy cập'),
    (404, 'AI_MODEL_NOT_FOUND', 'DRL_AI_MODEL'),
    (429, 'AI_QUOTA_LIMIT', 'hạn mức'),
    (500, 'AI_PROVIDER_UNAVAILABLE', 'tạm thời'),
    (503, 'AI_PROVIDER_UNAVAILABLE', 'tạm thời'),
    (418, 'AI_PROVIDER_REJECTED', 'chưa xử lý'),
    (None, 'AI_PROVIDER_REJECTED', 'chưa xử lý'),
])
def test_provider_http_diagnostics_are_static_and_safe(monkeypatch, caplog, provider, upstream, code, fragment):
    monkeypatch.setenv('DRL_AI_PROVIDER', provider)
    monkeypatch.setenv('DRL_AI_MODEL', 'private-fixture-model')
    calls=[]
    def fail(url, **kwargs):
        calls.append(url)
        # A provider body may echo prompts/credentials/URLs or contain markup.
        # Diagnostics must not even read it, nor log the exception.
        class UnsafeResponse:
            status_code=upstream
            @property
            def text(self):
                pytest.fail('do not access raw provider body')
            def json(self):
                pytest.fail('do not access raw provider JSON')
        raise requests.HTTPError('server-fixture-secret PRIVATE_QUESTION https://secret.test', response=UnsafeResponse())
    monkeypatch.setattr(chat.requests, 'post', fail)
    with caplog.at_level('WARNING', logger='backend.ai_errors'):
        r=client.post('/api/v1/chat', json=body())
    assert r.status_code==502  # Keep the existing frontend/API error contract.
    assert r.headers['X-AI-Error-Code']==code
    assert fragment in r.json()['detail']
    assert f'provider={provider}' in caplog.text and code in caplog.text
    for private in ['server-fixture-secret', 'private-fixture-model', 'PRIVATE_QUESTION', 'https://secret.test']:
        assert private not in r.text+str(r.headers)+caplog.text
    assert len(calls)==1, 'no retry, model discovery or fallback paid request'
    if upstream==404:
        assert 'không phải cách sửa mặc định' in r.text
    if upstream==429:
        assert 'chờ' in r.text


def test_guide_describes_server_owned_ai(monkeypatch):
    monkeypatch.setenv('DRL_AI_PROVIDER', 'LOCAL')
    r=client.post('/api/v1/chat', json=body())
    assert 'người dùng không nhập API key' in r.json()['reply']
    assert 'cấu hình AI trên trình duyệt' not in r.json()['reply']
