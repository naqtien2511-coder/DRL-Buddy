"""Removed-feed migration and strict JSON recovery. All storage is temporary."""
import json
from types import SimpleNamespace

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from starlette.responses import JSONResponse

from backend.deps import _clean
from backend.main import app
from drl import config, crawler, database
from drl.rss_crawler import (
    RETIRED_RSS_SOURCES, RSS_SOURCES, RssFeedSource, ensure_sources,
)
from drl.storage import initialize_storage

KEY, NAME, URL = RETIRED_RSS_SOURCES[0]


@pytest.fixture
def storage(tmp_path, monkeypatch):
    path = tmp_path / 'recovery.sqlite'
    monkeypatch.setattr(config, 'DB_PATH', path)
    initialize_storage()
    return path


def test_removed_feed_absent_from_catalog_and_not_recreated(storage):
    assert not RSS_SOURCES and KEY not in crawler.ALL_SOURCES
    assert not any(k == KEY for k, _ in crawler.SOURCE_CHOICES)
    ensure_sources(); ensure_sources()
    assert URL not in database.get_sources().get('url', []).tolist()
    response = TestClient(app).get('/api/v1/crawler/sources')
    assert response.status_code == 200
    assert len(response.json()['supported_sources']) == 7
    assert URL not in response.text


def test_retire_legacy_feed_without_deleting_posts_attendance_or_scores(storage):
    sid = database.create_source(NAME, URL, KEY)
    post = database.insert_source_post(sid, 'Workshop dữ liệu', URL, 'AUTO_CRAWL:'+KEY)
    aid = database.insert_activity({'source_post_id': post, 'title': 'Workshop lưu trước đây',
        'description': 'Mời tham gia workshop học thuật', 'expected_score': 5})
    database.mark_activity_done(aid)
    initialize_storage(); initialize_storage()
    before = database.get_activity(aid)
    assert before['expected_score'] == 5
    assert aid in set(database.get_completed_activities()['activity_id'])
    assert database.get_post(post)['source_id'] == sid
    row = database.get_sources().query('id == @sid').iloc[0]
    assert row.connection_status == 'REMOVED_BY_USER'
    client = TestClient(app)
    for _ in range(2):
        r = client.get('/api/v1/crawler/sources')
        assert r.status_code == 200 and URL not in r.text
    assert database.get_activity(aid) == before
    assert len(database.get_sources().query('source_type == @KEY')) == 1


def test_old_queued_feed_records_cannot_reactivate_source(storage):
    result = crawler.save_crawled_posts([dict(source_key=KEY, source_url=URL,
        title='Old queued item', content='Mời tham gia workshop', url='https://school.test/item')],
        require_complete=False, skip_past=False)
    assert result['skipped_disabled'] == 1
    assert result['n_posts'] == result['n_activities'] == 0
    assert database.get_activities().empty


def test_retire_by_url_even_if_old_source_type_differs(storage):
    sid = database.create_source('Legacy renamed feed', URL, 'public_web')
    ensure_sources()
    assert database.get_sources().query('id == @sid').iloc[0].connection_status == 'REMOVED_BY_USER'
    assert URL not in TestClient(app).get('/api/v1/crawler/sources').text


@pytest.mark.parametrize('value', [float('nan'), float('inf'), -float('inf'), np.float32('nan'), pd.NA, pd.NaT])
def test_nulls_are_json_null_not_server_error(value):
    cleaned = _clean({'items': [{'value': value, 'owner_key': 'private'}]})
    assert cleaned == {'items': [{'value': None}]}
    assert JSONResponse(cleaned).body == b'{"items":[{"value":null}]}'


def test_dataframe_series_numpy_are_recursively_cleaned():
    payload = {'frame': pd.DataFrame([{'score': 5., 'owner_key': 'private'}, {'score': None}]),
               'series': pd.Series([1., float('nan')]), 'array': np.array([float('inf'), 3.]),
               'flag': np.bool_(True)}
    result = _clean(payload)
    assert result['frame'] == [{'score': 5.}, {'score': None}]
    assert result['series'] == [1., None] and result['array'] == [None, 3.]
    assert result['flag'] is True
    json.dumps(result, allow_nan=False)


def test_mixed_nullable_rows_do_not_break_whole_warehouse(storage, monkeypatch):
    from backend.v1 import activities
    records = pd.DataFrame([
        dict(id=1, title='Workshop học thuật', description='Mời tham gia workshop kỹ năng',
             is_missing_time=None, is_missing_location=None, is_missing_content=None,
             duration_minutes=None, expected_score_min=None, expected_score_max=None),
        dict(id=2, title='Hoạt động có lịch', description='Nội dung bài đã lưu',
             is_missing_time=0, is_missing_location=1, is_missing_content=0,
             duration_minutes=90, expected_score_min=5, expected_score_max=5),
    ])
    monkeypatch.setattr(database, 'get_activities', lambda: records)
    response = TestClient(app).get('/api/v1/activities')
    assert response.status_code == 200
    assert len(response.json()['items']) == 2
    assert response.json()['items'][0]['missing_time'] == 0
    json.dumps(response.json(), allow_nan=False)
    calls=[]
    original=activities.activity_overview
    monkeypatch.setattr(activities, 'activity_overview', lambda d: (calls.append(d['id']), original(d))[1])
    r = TestClient(app).get('/api/v1/activities?limit=1')
    assert r.status_code == 200 and len(r.json()['items']) == 1
    assert len(calls) == 1  # auto-collection inventory must not enrich the whole DB
    assert TestClient(app).get('/api/v1/activities?limit=-1').status_code == 422


def test_synthetic_feed_save_then_all_read_apis_remain_healthy(storage):
    xml = b'<rss><channel><item><title>Workshop</title><link>https://school.test/event</link><description>Workshop hoc thuat cho sinh vien</description></item></channel></rss>'
    session = SimpleNamespace(get=lambda *a, **k: SimpleNamespace(content=xml, raise_for_status=lambda: None))
    adapter = RssFeedSource('fixture_rss', 'Synthetic RSS', 'https://feed.example.test/rss.xml')
    fetched = adapter.fetch(session=session)
    assert fetched.ok and fetched.n == 1
    records = [p.to_record() for p in fetched.posts]
    from backend.extension_service import save_posts
    result = save_posts(records)
    assert result['activities'] == 1 and not result['errors']
    assert save_posts(records)['duplicates'] == 1
    client = TestClient(app)
    for path in ['/health', '/api/v1/activities', '/api/v1/dashboard', '/api/v1/crawler/sources']:
        response = client.get(path)
        assert response.status_code == 200, (path, response.text)
        json.dumps(response.json(), allow_nan=False)


def test_manual_import_of_removed_catalog_feed_is_allowed(storage, monkeypatch):
    from backend import extension_service as service
    records=[dict(source_key='rss-extension', source_name=NAME, source_url=URL,
                  url='https://school.test/manual-item',title='Workshop thử nghiệm',content='Mời tham gia workshop',image_url='https://school.test/poster.jpg')]
    monkeypatch.setattr(service,'fetch_feed',lambda url:records)
    client=TestClient(app)
    r=client.post('/api/v1/extension/feed',json={'url':URL})
    assert r.status_code==200 and r.json()['activities']==1
    sources=client.get('/api/v1/crawler/sources').json()
    assert KEY not in {s['key'] for s in sources['supported_sources']}
    assert next(s for s in sources['sources'] if s['url']==URL)['connection_status'].startswith('MANUAL_ONLY')
    ensure_sources()
    assert database.get_sources().query('url == @URL').iloc[0].source_type=='rss-extension'


def test_actual_feed_input_and_bad_feed_leave_other_apis_healthy(storage, monkeypatch):
    """Exercise the mounted /extension/feed endpoint, not only crawler adapters."""
    from backend import extension_service as service
    from urllib.parse import urlsplit
    import urllib3
    url = 'https://feed.example.test/rss.xml'
    body = b'<rss><channel><item><title>Workshop</title><link>https://school.test/activity</link><description><![CDATA[<p>Workshop hoc thuat cho sinh vien</p>]]></description></item></channel></rss>'
    class Response:
        status = 200
        headers = {}
        def __init__(self):
            self.cursor = 0
        def read(self, size, **kwargs):
            part = body[self.cursor:self.cursor+size]
            self.cursor += len(part)
            return part
        def close(self): pass
    monkeypatch.setattr(service, '_public_target', lambda u: (urlsplit(u), '8.8.8.8', 443))
    monkeypatch.setattr(urllib3, 'HTTPSConnectionPool', lambda *a, **k:
        SimpleNamespace(request=lambda *a, **k: Response(), close=lambda: None))
    client = TestClient(app)
    response = client.post('/api/v1/extension/feed', json={'url': url})
    assert response.status_code == 200 and response.json()['activities'] == 1
    assert client.post('/api/v1/extension/feed', json={'url': url}).json()['duplicates'] == 1
    body = b'<html>Provider quota exceeded</html>'
    assert client.post('/api/v1/extension/feed', json={'url': url}).status_code == 422
    assert len(database.get_activities()) == 1
    for path in ['/health', '/api/v1/activities', '/api/v1/dashboard', '/api/v1/crawler/sources']:
        r = client.get(path)
        assert r.status_code == 200, (path, r.text)
        json.dumps(r.json(), allow_nan=False)


def test_direct_app_lifespan_initializes_empty_database(tmp_path, monkeypatch):
    monkeypatch.setattr(config, 'DB_PATH', tmp_path/'direct.sqlite')
    with TestClient(app) as client:
        assert client.get('/health').status_code == 200
        assert client.get('/api/v1/activities').json() == {'items': [], 'total': 0}
        assert client.get('/api/v1/auth/me').status_code == 200


def test_feed_redirect_still_has_bounded_limit(storage, monkeypatch):
    from backend import extension_service as service
    from urllib.parse import urlsplit
    import urllib3
    calls=[]
    def target(url):
        calls.append(url)
        return urlsplit(url), '8.8.8.8', 443
    monkeypatch.setattr(service, '_public_target', target)
    response = SimpleNamespace(status=302, headers={'Location': URL}, close=lambda: None)
    monkeypatch.setattr(urllib3, 'HTTPSConnectionPool', lambda *a, **k:
        SimpleNamespace(request=lambda *a, **k: response, close=lambda: None))
    r = TestClient(app).post('/api/v1/extension/feed', json={'url': 'https://feed.example.test/redirect'})
    assert r.status_code == 422 and len(calls)==4
