from types import SimpleNamespace
import pytest
from drl import crawler, database
from drl.math_crawler import MATH_SOURCES, MathNewsSource, ensure_sources


def test_sources_registered():
    for key, name, url in MATH_SOURCES:
        assert key in crawler.ALL_SOURCES
        assert (key, name) in crawler.SOURCE_CHOICES


def test_pagination_detail_links_and_dates(monkeypatch):
    monkeypatch.setattr(crawler.time, 'sleep', lambda _: None)
    key, name, url = MATH_SOURCES[0]
    adapter = MathNewsSource(key, name, url)
    path = url.replace('https://www.math.hcmus.edu.vn', '')
    calls = []
    def response(html):
        return SimpleNamespace(content=html.encode(), raise_for_status=lambda: None)
    class Session:
        def get(self, target, **kwargs):
            calls.append(target)
            if target == url:
                return response(f'<table class="category"><tbody><tr><td><a href="{path}/123-workshop">Workshop</a></td><td>30/11/2026</td></tr><tr><td><a href="https://evil.test/123">Bad</a></td></tr></tbody></table><a class="pagenav" href="?start=15">2</a>')
            if target == url + '?start=15':
                return response(f'<table class="category"><tbody><tr><td><a href="{path}/124-seminar">Seminar</a></td></tr></tbody></table>')
            return response('<nav>DO NOT IMPORT</nav><div itemprop="articleBody"><p>Đăng ký tham gia: <a href="https://forms.gle/test">Tại đây</a></p><p>Thời gian: 08h00 ngày 25/12/2026</p></div><footer>IGNORE</footer>')
    result = adapter.fetch(max_pages=2, per_page=5, session=Session())
    assert result.ok and result.n == 2
    assert result.posts[0].published_at == '2026-11-30'
    assert len(calls) == 4
    assert 'https://forms.gle/test' in result.posts[0].content
    from backend.registration_links import registration_links
    assert registration_links(result.posts[0].content) == ['https://forms.gle/test']
    assert 'DO NOT IMPORT' not in result.posts[0].content
    assert result.posts[0].source_url == url
    assert result.posts[0].external_id == 'math-123'


def test_detail_missing_not_whole_page():
    assert MathNewsSource.detail_content('<nav>Long sidebar information</nav>', MATH_SOURCES[0][2]) == ''


def test_sources_and_dedup_temp_database(tmp_path):
    db = tmp_path / 'math.db'
    database.init_db(db)
    ensure_sources(db)
    ensure_sources(db)
    sources = database.get_sources(db)
    assert sum(sources.source_type.isin([s[0] for s in MATH_SOURCES])) == 2
    key, name, url = MATH_SOURCES[0]
    record = dict(source_key=key, source_name=name, source_url=url, external_id='math-123', title='Seminar kiểm thử', content='Thông báo seminar, mời sinh viên tham gia.', url=url + '/123-seminar')
    first = crawler.save_crawled_posts([record], db_path=db, require_complete=False, skip_past=False)
    again = crawler.save_crawled_posts([record], db_path=db, require_complete=False, skip_past=False)
    assert first['n_posts'] == 1, first
    assert again['n_posts'] == 0 and again['duplicates'] == 1
    posts = database.query_df('SELECT * FROM SourcePosts WHERE external_post_id=?', ('math-123',), db)
    assert len(posts) == 1
