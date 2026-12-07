from types import SimpleNamespace
import pytest
from drl import crawler, database
from drl.rss_crawler import RssFeedSource, parse_feed, ensure_sources

# Exercise the reusable reader without re-enabling the removed live feed.
KEY, NAME, URL = 'fixture_rss', 'Synthetic RSS', 'https://feed.example.test/rss.xml'


@pytest.fixture(autouse=True)
def isolated_adapter(monkeypatch):
    import drl.rss_crawler as rss
    catalog = ((KEY, NAME, URL),)
    monkeypatch.setattr(rss, 'RSS_SOURCES', catalog)
    monkeypatch.setattr(crawler, 'RSS_SOURCES', catalog)
    monkeypatch.setitem(crawler.ALL_SOURCES, KEY, RssFeedSource(KEY, NAME, URL))
    monkeypatch.setattr(crawler, 'SOURCE_CHOICES', [*crawler.SOURCE_CHOICES, (KEY, NAME)])
XML = '''<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Test</title>
<item><title>Workshop kiểm thử</title><link>https://www.facebook.com/test/posts/123</link><guid>test123</guid><pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate><description>Short</description><content:encoded><![CDATA[<p>Mời sinh viên tham gia workshop lúc 08h00 ngày 25/12/2026.</p><p>Đăng ký: <a href="https://forms.gle/synthetic">Tại đây</a></p><img src="https://example.test/image"><script>bad()</script>]]></content:encoded></item>
<item><title>Duplicate</title><link>https://www.facebook.com/test/posts/123</link><description>Duplicate</description></item>
<item><title>Unsafe link</title><link>javascript:alert(1)</link><description>Ignore</description></item>
</channel></rss>'''

class Session:
    def __init__(self, payload=XML): self.payload, self.calls = payload, []
    def get(self, url, **kwargs):
        self.calls.append(url)
        return SimpleNamespace(content=self.payload.encode(), status_code=200, raise_for_status=lambda: None)


def test_registered_and_extracts_text_links_dates_without_fetching_posts():
    assert KEY in crawler.ALL_SOURCES and (KEY, NAME) in crawler.SOURCE_CHOICES
    session = Session()
    result = crawler.ALL_SOURCES[KEY].fetch(session=session)
    assert result.ok and result.n == 1 and session.calls == [URL]
    post = result.posts[0]
    assert post.source_url == URL and post.external_id.startswith(KEY+':')
    assert post.published_at == '2026-11-30T10:00:00+00:00'
    assert '25/12/2026' in post.content and 'https://forms.gle/synthetic' in post.content
    assert 'bad()' not in post.content and '<img' not in post.content


def test_known_urls_and_limit():
    adapter = crawler.ALL_SOURCES[KEY]
    assert adapter.fetch(session=Session(), known_urls={'https://www.facebook.com/test/posts/123'}).n == 0
    assert adapter.fetch(session=Session(), per_page=1).n == 1


@pytest.mark.parametrize('payload', ['<html>Quota exceeded</html>', '<rss>', '<rss><channel><!ENTITY bad "xx"></channel></rss>', '<!DOCTYPE rss><rss><channel/></rss>'])
def test_bad_xml_and_provider_html_are_errors(payload):
    assert not crawler.ALL_SOURCES[KEY].fetch(session=Session(payload)).ok


def test_empty_valid_feed():
    result = crawler.ALL_SOURCES[KEY].fetch(session=Session('<rss><channel/></rss>'))
    assert result.ok and result.n == 0


def test_sources_save_pipeline_dedup_in_temporary_database(tmp_path, monkeypatch):
    monkeypatch.setattr(crawler.time, 'sleep', lambda _: None)
    db = tmp_path/'rss.db'
    database.init_db(db)
    ensure_sources(db); ensure_sources(db)
    assert sum(database.get_sources(db).source_type == KEY) == 1
    records, status = crawler.crawl_to_records(source_keys=[KEY], session=Session(), activity_only=False, upcoming_only=False)
    assert len(records) == 1 and status[0]['Trạng thái'] == 'OK'
    first = crawler.save_crawled_posts(records, db_path=db, require_complete=False, skip_past=False)
    again = crawler.save_crawled_posts(records, db_path=db, require_complete=False, skip_past=False)
    assert first['n_posts'] == 1 and again['n_posts'] == 0 and again['duplicates'] == 1
    assert len(database.query_df('SELECT * FROM SourcePosts',db_path=db)) == 1


def test_health_checks_rss_content(monkeypatch):
    session = Session()
    monkeypatch.setattr(crawler, '_session', lambda: session)
    result = next(r for r in crawler.health_check() if r.get('probe_kind') == 'rss')
    assert result['rss_readable'] is True and result['connection_ok'] is True
    session.payload = '<html>Not RSS</html>'
    result = next(r for r in crawler.health_check() if r.get('probe_kind') == 'rss')
    assert result['rss_readable'] is False
