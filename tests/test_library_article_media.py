"""Synthetic Drupal fixtures based on public article structure; no network/private DB writes."""
from types import SimpleNamespace
import pytest
from drl import crawler,database,config
from drl.library_crawler import LibraryNewsSource,LIBRARY_SOURCES,ensure_sources
from drl.article_media import article_image,safe_image_url
from backend.v1.activities import list_activities

URL=LIBRARY_SOURCES[0][2]
LIST='''<main><div class="views-row"><h4><a href="/index.php/node/783">BÁO CÁO CHUYÊN ĐỀ: Tìm hiểu Scopus</a></h4><time>27/11/2026</time><img src="/sites/default/files/scopus.jpg?itok=test"></div>
<div class="views-row"><h3><a href="/node/784">Chuyên đề kỹ năng tìm kiếm tài liệu EDS</a></h3><img data-src="/poster.jpg"></div>
<h4><a href="/node/783">Duplicate alias</a></h4><h4><a href="https://elsewhere.test/node/80">external</a></h4>
<h4><a href="/vi/user/login">Login</a></h4><nav class="pager"><a href="/vi/news?page=1">Next</a><a href="https://elsewhere.test/vi/news?page=2">External</a></nav></main>'''
DETAIL='''<html><head><meta property="og:image" content="/full-poster.jpg"></head><body><nav>Menu never ingest</nav><article><div class="field--name-body"><p>Mời sinh viên tham gia chuyên đề kỹ năng nghiên cứu khoa học.</p><p>Thời gian: 13g30 ngày 26/12/2027.</p><p>Địa điểm: Thư viện tầng 10, cơ sở Nguyễn Văn Cừ.</p><a href="https://forms.gle/synthetic">Đăng ký</a><script>bad()</script></div></article><footer>Footer</footer></body></html>'''

class Session:
    def __init__(self,fail=False):self.calls=[];self.fail=fail
    def get(self,url,**kwargs):
        self.calls.append(url)
        def check():
            if self.fail:
                import requests
                raise requests.HTTPError(response=SimpleNamespace(status_code=403))
        text=LIST if '/vi/news' in url else DETAIL
        return SimpleNamespace(content=text.encode(),text=text,status_code=403 if self.fail else 200,raise_for_status=check)


def test_library_registered_listing_images_aliases_dates_and_safe_pagination():
    source=LibraryNewsSource();items,pages=source.listing_items(LIST)
    assert len(items)==2 and pages==[1]
    assert items[0]['url']=='https://glib.hcmus.edu.vn/node/783'
    assert items[0]['published_at']=='2026-11-27' and 'scopus.jpg?itok=test' in items[0]['image_url']
    assert source.key in crawler.ALL_SOURCES
    assert crawler.is_activity_like(items[0]['title'])
    text=source.detail_content(DETAIL,items[0]['url'])
    assert 'Menu' not in text and 'Footer' not in text and 'bad()' not in text
    assert 'https://forms.gle/synthetic' in text
    assert source.detail_content('<body>Only menu</body>',URL)==''


def test_bounded_fetch_full_poster_known_alias_and_no_event_date_from_publication(monkeypatch):
    monkeypatch.setattr(crawler.time,'sleep',lambda _:None)
    session=Session();result=LibraryNewsSource().fetch(session=session,max_pages=1,per_page=1)
    assert result.ok and result.n==1 and len(session.calls)==2
    post=result.posts[0]
    assert post.image_url=='https://glib.hcmus.edu.vn/full-poster.jpg'
    assert post.published_at=='2026-11-27' and post.start_time==''
    assert post.to_record()['image_url']==post.image_url
    session=Session();result=LibraryNewsSource().fetch(session=session,max_pages=1,known_urls={'https://glib.hcmus.edu.vn/index.php/node/783','https://glib.hcmus.edu.vn/node/784'})
    assert result.n==0 and len(session.calls)==1


def test_library_block_is_honest_no_placeholder_records():
    r=LibraryNewsSource().fetch(session=Session(fail=True))
    assert not r.ok and r.n==0 and '403' in r.message


@pytest.mark.parametrize('url',['javascript:alert(1)','data:image/png;base64,x','file:///etc/passwd','http://localhost/x','http://127.0.0.1/x','http://169.254.169.254/x','http://192.168.0.1/x','http://[::1]/x','https://name:password@school.test/x','https://school.test:9000/x','https://school.test/a.svg'])
def test_unsafe_image_urls_are_not_exposed(url):assert safe_image_url(url)==''


def test_media_og_lazy_images_relative_and_no_logo_navigation():
    assert article_image(DETAIL,URL)=='https://glib.hcmus.edu.vn/full-poster.jpg'
    assert article_image('<article><img alt="logo" src="/logo.jpg"><img width="1" src="/track.gif"><img data-src="/actual.jpg"></article>',URL).endswith('/actual.jpg')
    assert article_image('<p><img src="/poster.jpg"></p>',URL,'body').endswith('/poster.jpg')
    assert article_image('<header><img src="/logo.jpg"></header>',URL)==''


def test_library_pipeline_keeps_images_and_source_in_api_dedup_and_old_db(tmp_path,monkeypatch):
    monkeypatch.setattr(crawler.time,'sleep',lambda _:None)
    db=tmp_path/'library.db';monkeypatch.setattr(config,'DB_PATH',db);database.init_db(db)
    ensure_sources(db);ensure_sources(db)
    assert sum(database.get_sources(db).source_type=='library_news_html')==1
    records,_=crawler.crawl_to_records(source_keys=['library_news_html'],max_pages=1,per_page=1,session=Session(),upcoming_only=False,activity_only=False)
    r=crawler.save_crawled_posts(records,db_path=db,skip_past=False,require_complete=False)
    assert r['n_posts']==r['n_activities']==1 and r['errors']==[]
    again=crawler.save_crawled_posts(records,db_path=db,skip_past=False,require_complete=False)
    assert again['duplicates']==1
    database.init_db(db) # Idempotent migration preserves content.
    item=list_activities()['items'][0]
    assert item['image_url'].endswith('/full-poster.jpg') and item['source_name'].startswith('Thư viện HCMUS')
    assert item['published_at']=='2026-11-27'
    assert database.get_posts(db).iloc[0]['image_url']==item['image_url']
    database.update_activity(item['id'],{'image_url':'javascript:bad()'},db)
    assert list_activities()['items'][0]['image_url'].endswith('/full-poster.jpg') # valid post fallback


def test_existing_database_adds_media_without_changing_scores(tmp_path):
    db=tmp_path/'old.db';database.init_db(db)
    a=database.insert_activity({'title':'Old record','expected_score':7,'score_estimate_source':'ADMIN_SET'},db)
    with database.transaction(db) as c:
        c.execute('ALTER TABLE Activities DROP COLUMN image_url')
        c.execute('ALTER TABLE SourcePosts DROP COLUMN image_url')
    database.init_db(db)
    old=database.get_activity(a,db)
    assert old['image_url'] is None and old['expected_score']==7


def test_existing_source_post_and_rss_media_are_not_lost():
    from drl.rss_crawler import RssFeedSource
    xml='''<rss xmlns:media="http://search.yahoo.com/mrss/"><channel><item><title>Workshop</title><link>https://school.test/post</link><description>Tham gia</description><media:thumbnail url="https://school.test/poster.jpg"/></item></channel></rss>'''
    session=SimpleNamespace(get=lambda *a,**k:SimpleNamespace(content=xml.encode(),raise_for_status=lambda:None))
    r=RssFeedSource('test','Test','https://school.test/rss').fetch(session=session)
    assert r.posts[0].image_url=='https://school.test/poster.jpg'


def test_full_rescan_only_fills_missing_image_not_duplicate_or_overwrite(tmp_path,monkeypatch):
    monkeypatch.setattr(crawler.time,'sleep',lambda _:None)
    db=tmp_path/'rescan.db';database.init_db(db)
    record=LibraryNewsSource().fetch(session=Session(),max_pages=1,per_page=1).posts[0].to_record()
    crawler.save_crawled_posts([record],db_path=db,require_complete=False,skip_past=False)
    a=database.get_activities(db_path=db).iloc[0]
    database.update_activity(int(a['id']),{'image_url':'','expected_score':9,'score_estimate_source':'ADMIN_SET'},db)
    with database.transaction(db) as c:c.execute("UPDATE SourcePosts SET image_url='' WHERE id=?",(int(a['source_post_id']),))
    r=crawler.save_crawled_posts([record],db_path=db,require_complete=False,skip_past=False)
    assert r['n_posts']==r['n_activities']==0 and r['duplicates']==r['media_updated']==1
    updated=database.get_activity(int(a['id']),db)
    assert updated['expected_score']==9 and updated['image_url']==record['image_url']
    r=crawler.save_crawled_posts([{**record,'image_url':'https://school.test/replacement.jpg'}],db_path=db,require_complete=False,skip_past=False)
    assert r['media_updated']==0 and database.get_activity(int(a['id']),db)['image_url']==record['image_url']


def test_wp_ctsv_and_html_media_make_it_to_records():
    p=crawler.HcmusPostsSource()._to_post({'id':1,'title':{'rendered':'Workshop'},'content':{'rendered':'<p>Body</p><img src="/poster.jpg">'},'_embedded':{'wp:featuredmedia':[{'source_url':'https://hcmus.edu.vn/featured.jpg'}]}})
    assert p.to_record()['image_url']=='https://hcmus.edu.vn/featured.jpg'
    assert crawler.CtsvApiSource()._to_post({'idCode':2,'title':'Workshop','imageUrl':'/photo.jpg'}).to_record()['image_url']=='https://ctsv.hcmus.edu.vn/photo.jpg'
    media={};response=SimpleNamespace(text='<article><p>'+('Đọc thông tin. '*20)+'</p><img src="/article.jpg"></article>',raise_for_status=lambda:None)
    crawler.FitNewsSource()._fetch_detail(SimpleNamespace(get=lambda *a,**k:response),'https://fit.hcmus.edu.vn/post',media=media)
    assert media['image_url']=='https://fit.hcmus.edu.vn/article.jpg'
