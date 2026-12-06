"""Extension-only integration tests. All writes use a temporary SQLite DB."""
import io
import json
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from fastapi import HTTPException
from backend.main import app
from backend import extension_service as service
from drl import config, database


@pytest.fixture
def client(tmp_path, monkeypatch):
    db = tmp_path / 'extension.db'
    monkeypatch.setattr(config, 'DB_PATH', db)
    database.init_db(db)
    for i in range(2, 6):
        database.upsert_criterion({'code': f'TC_{i}', 'name': f'Tiêu chí {i}', 'max_score': 25}, db)
    with TestClient(app) as c:
        yield c


def batch(content='HỘI THẢO KỸ NĂNG SINH VIÊN\nThời gian: 08h30 - 11h30 ngày 22/12/2026\nĐịa điểm: Hội trường I, 227 Nguyễn Văn Cừ\nĐơn vị tổ chức: Phòng CTSV HCMUS\nHạn đăng ký: 23h59 ngày 20/12/2026. Cộng điểm rèn luyện TC_2.'):
    return {'source_url': 'https://www.facebook.com/osa.hcmus?mibextid=tracking', 'posts': [
        {'post_url': 'https://m.facebook.com/osa.hcmus/posts/12345?fbclid=tracking', 'content': content, 'scraped_at': datetime.now(timezone.utc).isoformat()}
    ]}


def test_real_pipeline_and_duplicate_idempotence(client):
    r = client.post('/api/v1/extension/facebook', json=batch(), headers={'Origin': 'https://www.facebook.com'})
    assert r.status_code == 200, r.text
    assert r.headers['access-control-allow-origin'] == '*'
    result = r.json()
    assert result['ok'] and result['inserted'] == 1 and result['activities'] == 1, result
    assert not result['errors'], result
    posts = database.get_posts()
    assert len(posts) == 1
    assert posts.iloc[0]['url'] == 'https://www.facebook.com/osa.hcmus/posts/12345'
    assert posts.iloc[0]['fetch_method'] == 'AUTO_CRAWL:facebook-worker'
    conn = database.get_connection()
    try:
        activity = dict(conn.execute('SELECT * FROM Activities').fetchone())
        assert activity['location'] and activity['start_time'] and activity['registration_deadline'], activity
        assert activity['verification_status'] != 'VERIFIED', activity
    finally: conn.close()
    again = client.post('/api/v1/extension/facebook', json=batch()).json()
    assert (again['inserted'], again['duplicates'], again['activities']) == (0, 1, 0)


def test_duplicates_in_same_batch_and_by_content(client):
    data = batch(); data['posts'] *= 2
    result = client.post('/api/v1/extension/facebook', json=data).json()
    assert (result['inserted'], result['duplicates']) == (1, 1), result
    other = batch(); other['posts'][0]['post_url'] = 'https://www.facebook.com/osa.hcmus/posts/99999'
    assert client.post('/api/v1/extension/facebook', json=other).json()['duplicates'] == 1


@pytest.mark.parametrize('origin', ['https://www.facebook.com', 'chrome-extension://abcdefghijklmnopabcdefghijklmnop', 'https://random.example'])
def test_cors_preflight_and_error_responses(client, origin):
    r = client.options('/api/v1/extension/facebook', headers={'Origin': origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type'})
    assert r.status_code == 200
    assert r.headers['access-control-allow-origin'] == '*'
    assert 'access-control-allow-credentials' not in r.headers
    bad = client.post('/api/v1/extension/facebook', json={}, headers={'Origin': origin})
    assert bad.status_code == 422 and bad.headers['access-control-allow-origin'] == '*'


@pytest.mark.parametrize('mutation', ['empty', 'whitespace', 'badurl', 'badsource', 'naive', 'oversize', 'toomany'])
def test_validation_no_write(client, mutation):
    data = batch()
    if mutation == 'empty': data['posts'] = []
    elif mutation == 'whitespace': data['posts'][0]['content'] = '   '
    elif mutation == 'badurl': data['posts'][0]['post_url'] = 'https://www.facebook.com.evil.test/x/posts/1'
    elif mutation == 'badsource': data['source_url'] = 'javascript:alert(1)'
    elif mutation == 'naive': data['posts'][0]['scraped_at'] = '2026-11-30T12:00:00'
    elif mutation == 'oversize': data['posts'][0]['content'] = 'a' * 20001
    elif mutation == 'toomany': data['posts'] *= 101
    assert client.post('/api/v1/extension/facebook', json=data).status_code == 422
    assert database.get_posts().empty


def test_size_and_content_type(client):
    headers = {'Content-Type': 'application/json', 'Origin': 'https://www.facebook.com'}
    r = client.post('/api/v1/extension/facebook', content=b'x' * 2200001, headers=headers)
    assert r.status_code == 413 and r.headers['access-control-allow-origin'] == '*'
    assert client.post('/api/v1/extension/facebook', content='{}').status_code == 415


@pytest.mark.parametrize('path', ['/api/extension/download', '/api/v1/extension/download'])
def test_zip_is_current_and_self_contained(client, path):
    r = client.get(path)
    assert r.status_code == 200 and r.headers['content-type'] == 'application/zip'
    assert r.headers['content-disposition'] == 'attachment; filename="smart-drl-extension.zip"'
    root = Path(__file__).resolve().parents[1] / 'chrome_plugin'
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        assert z.testzip() is None
        manifest = json.loads(z.read('manifest.json'))
        assert manifest['manifest_version'] == 3
        for item in ['popup.js', 'content.js', 'shared.js', 'facebook.js', 'background.js', 'integration.js', 'icons/icon128.png']:
            assert z.read(item) == (root / item).read_bytes()
        assert json.loads(z.read('install-config.json'))['web_url'] == 'http://testserver'
        assert not any('..' in name or 'node_modules' in name for name in z.namelist())


@pytest.mark.parametrize('url', ['http://localhost/feed', 'http://127.0.0.1/feed', 'http://169.254.169.254/latest/meta-data', 'https://[::1]/feed', 'file:///etc/passwd', 'https://user:pass@example.com/feed', 'https://example.com:8443/feed'])
def test_feed_ssrf_rejection(client, url):
    assert client.post('/api/v1/extension/feed', json={'url': url}).status_code == 422


def test_feed_parse_and_save(client, monkeypatch):
    import urllib3
    xml = b'<rss version="2.0"><channel><item><title>Hoi thao</title><link>https://example.com/posts/1</link><description>Hoat dong sinh vien</description></item></channel></rss>'
    class Response:
        status = 200
        headers = {}
        def __init__(self): self.done = False
        def read(self, *args, **kwargs):
            if self.done: return b''
            self.done = True; return xml
        def close(self): pass
    class Pool:
        def __init__(self, host, **kwargs): assert host == '93.184.215.14'
        def request(self, *args, **kwargs): return Response()
        def close(self): pass
    monkeypatch.setattr(service, '_public_target', lambda u: (__import__('urllib.parse', fromlist=['urlsplit']).urlsplit(u), '93.184.215.14', 443))
    monkeypatch.setattr(urllib3, 'HTTPSConnectionPool', Pool)
    result = client.post('/api/v1/extension/feed', json={'url': 'https://example.com/feed.xml'}).json()
    assert result['inserted'] == 1 and result['activities'] == 1, result


def test_sync_reuses_original_schema(client):
    assert client.post('/api/v1/extension/sync', json={'payload': {}}).status_code == 422


def test_manifest_preserves_old_permissions():
    root = Path(__file__).resolve().parents[1]
    before = json.loads((root / 'devtests/extension_baseline/manifest.json').read_text())
    after = json.loads((root / 'chrome_plugin/manifest.json').read_text())
    assert set(before['permissions']) <= set(after['permissions'])
    assert set(before['host_permissions']) <= set(after['host_permissions'])
    assert all(item in after['content_scripts'] for item in before['content_scripts'])


def test_school_sync_keeps_score_when_only_timetable(client):
    from drl.academic_scope import academic_owner
    client.get('/api/v1/auth/me')
    owner = 'guest:' + client.cookies.get('drl_guest_scope')
    with academic_owner(owner):
        database.upsert_profile({'student_id': '00000001', 'semester': 'HK1_2026_2027', 'current_total_score': 61, 'target_score': 90})
    payload = json.loads((Path(__file__).resolve().parents[1] / 'devtests/fixtures_sync_real.json').read_text())
    r = client.post('/api/v1/extension/sync', json={'payload': payload})
    assert r.status_code == 200 and r.json()['ok'], r.text
    with academic_owner(owner):
        profile = database.get_profile('00000001', 'HK1_2026_2027')
        assert profile['current_total_score'] == 61 and profile['target_score'] == 90
        assert len(database.get_schedule('00000001')) == 7


def test_facebook_fallback_distinct_and_dedup(client):
    data = batch()
    fallback = 'https://www.facebook.com/osa.hcmus#post-' + 'a' * 64
    data['posts'][0]['post_url'] = fallback
    assert client.post('/api/v1/extension/facebook', json=data).json()['inserted'] == 1
    assert client.post('/api/v1/extension/facebook', json=data).json()['duplicates'] == 1
    assert service.facebook_url(fallback, post=True) == fallback
    assert service.facebook_url(fallback.replace('a' * 64, 'b' * 64), post=True) != fallback
    data['posts'][0]['post_url'] = fallback.replace('osa.hcmus', 'other.page')
    assert client.post('/api/v1/extension/facebook', json=data).status_code == 422


@pytest.mark.parametrize('url', [
    'https://www.facebook.com/page/photo/123',
    'https://www.facebook.com/photo.php?fbid=123',
    'https://www.facebook.com/photo/?fbid=456',
])
def test_photo_links(client, url):
    assert service.facebook_url(url, post=True) == url.replace('/?', '?').rstrip('/')


@pytest.mark.parametrize('fragment', ['post-1', 'post-evil', 'arbitrary'])
def test_fallback_rejects_arbitrary_fragments(fragment):
    with pytest.raises(HTTPException):
        service.facebook_url('https://www.facebook.com/page#' + fragment, post=True)
