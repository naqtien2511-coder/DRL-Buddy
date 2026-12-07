"""No network or production writes: adapter catalog and source identity fixtures."""
from types import SimpleNamespace
import pandas as pd
from drl import crawler, database
from backend.v1.crawler import sources


def test_catalog_has_seven_distinct_urls_without_invented_saved_rows(monkeypatch):
    import drl.math_crawler
    import drl.rss_crawler
    import drl.library_crawler
    monkeypatch.setattr(drl.library_crawler,'ensure_sources',lambda:None)
    monkeypatch.setattr(drl.math_crawler, 'ensure_sources', lambda: None)
    monkeypatch.setattr(drl.rss_crawler, 'ensure_sources', lambda: None)
    monkeypatch.setattr(database, 'get_sources', lambda: pd.DataFrame([
        {'id': 1, 'name': 'FIT', 'source_type': 'fit_news', 'url': ''}]))
    monkeypatch.setattr(database, 'count_duplicates', lambda: 0)
    monkeypatch.setattr(database, 'dashboard_stats', lambda: {})
    result = sources()
    assert len(result['sources']) == 1
    catalog = result['supported_sources']
    assert len(catalog) == len({r['url'] for r in catalog}) == 7
    assert all(r['url'].startswith('https://') for r in catalog)
    assert next(r for r in catalog if r['key'] == 'fit_news')['url'] == crawler.FitNewsSource.listing


def test_record_preserves_origin_and_crawl_uses_distinct_adapter_urls(monkeypatch):
    posts = [crawler.CrawledPost(source_key=k, source_name=a.name,
        source_url=getattr(a, 'base', ''), external_id=k,
        title='Workshop fixture',content='Mời tham gia',url='https://school.test/'+k)
        for k,a in crawler.ALL_SOURCES.items() if k in ('hcmus_events','hcmus_posts','fit_news')]
    monkeypatch.setattr(crawler, 'crawl_all', lambda *a, **kw: [SimpleNamespace(
        posts=posts, source_name='fixture',ok=True,n=3,elapsed_s=0,message='',scanned_count=3,expired_count=0)])
    records, _ = crawler.crawl_to_records()
    assert len({r['source_url'] for r in records}) == 3
    assert records[-1]['source_url'] == crawler.FitNewsSource.listing
    assert posts[-1].to_record()['source_url'] == crawler.FitNewsSource.base


def test_legacy_records_without_url_register_separate_sources(tmp_path):
    db = tmp_path / 'sources.db'
    database.init_db(db)
    cache = {}
    ids = [crawler._get_or_create_source({'source_key':key},cache,db)
           for key in ('hcmus_posts','hcmus_events','fit_news')]
    assert len(set(ids)) == 3
    rows = database.get_sources(db)
    assert all(rows.url.str.startswith('https://'))
    assert len(rows) == 3
