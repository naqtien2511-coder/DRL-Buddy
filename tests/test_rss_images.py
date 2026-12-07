"""No network: direct RSS image preservation and conservative title lookup."""
from types import SimpleNamespace
from xml.etree import ElementTree as ET

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend import extension_service as service
from backend.feed_media import lookup_image, store_image, title_matches
from drl import config, database
from drl.article_media import feed_item_image
from drl.storage import initialize_storage

TITLE='Logistic Regression Model For Differentially-Private Matrix Masking Data'
PAGE='https://www.math.hcmus.edu.vn/tin-tuc/tin-nghien-cuu/1456-seminar'
IMAGE='https://www.math.hcmus.edu.vn/images/seminar.png'
FEED='https://rss.app/feeds/synthetic.xml'
POST='https://m.facebook.com/khoatoantinhoc/posts/fixture'
XML=f'''<rss xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>Faculty feed</title><item><title>{TITLE}</title><link>{POST}</link><dc:creator>Khoa Toán - Tin học</dc:creator><pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>Seminar kỹ năng học thuật cho sinh viên.</p><a href="https://forms.gle/fixture">Đăng ký</a><img src="https://school.test/inline.jpg"/>]]></description><media:content medium="image" url="{IMAGE}"/></item></channel></rss>'''.encode()


@pytest.fixture
def storage(tmp_path,monkeypatch):
    monkeypatch.setattr(config,'DB_PATH',tmp_path/'images.sqlite')
    initialize_storage()


@pytest.fixture
def feed(monkeypatch):
    monkeypatch.setattr(service,'fetch_public_bytes',lambda url,**kw:(XML,FEED))


def test_import_retains_original_title_media_creator_publication_and_links(feed):
    rec=service.fetch_feed(FEED+'?fbclid=tracking')[0]
    assert rec['title']==TITLE and rec['image_url']==IMAGE
    assert rec['source_url']==FEED and rec['source_name']=='Faculty feed'
    assert rec['organizer']=='Khoa Toán - Tin học'
    assert rec['published_at']=='2026-11-30T10:00:00+00:00'
    assert 'https://forms.gle/fixture' in rec['content']
    assert '<img' not in rec['content']


@pytest.mark.parametrize('markup,expected',[
 ('<media:thumbnail url="https://school.test/a.jpg"/>','https://school.test/a.jpg'),
 ('<enclosure type="image/png" url="/poster.png"/>','https://school.test/poster.png'),
 ('<link rel="enclosure" type="image/jpeg" href="/poster.jpg"/>','https://school.test/poster.jpg'),
 ('<media:content medium="video" url="https://school.test/movie.mp4"/>','https://school.test/inline.jpg'),
 ('<media:thumbnail url="http://127.0.0.1/private.jpg"/>','https://school.test/inline.jpg'),
 ('<media:thumbnail url="javascript:alert(1)"/>','https://school.test/inline.jpg'),
])
def test_rss_media_variants_and_unsafe_images(markup,expected):
    item=ET.fromstring('<item xmlns:media="http://search.yahoo.com/mrss/">'+markup+'</item>')
    assert feed_item_image(item,'<img src="/inline.jpg"/>','https://school.test/article')==expected


def test_duplicate_import_repairs_media_without_touching_content_points_or_attendance(storage,feed):
    client=TestClient(app)
    first=client.post('/api/v1/extension/feed',json={'url':FEED}).json()
    assert first['inserted']==1 and first['activities']==1
    row=database.get_activities().iloc[0];aid=int(row.id);pid=int(row.source_post_id)
    client.post(f'/api/v1/activities/{aid}',json={'done':True})
    with database.transaction() as conn:
        conn.execute('UPDATE SourcePosts SET image_url=NULL WHERE id=?',(pid,))
        conn.execute('UPDATE Activities SET image_url=NULL WHERE id=?',(aid,))
    before=database.get_activity(aid)
    result=client.post('/api/v1/extension/feed',json={'url':FEED}).json()
    assert result['inserted']==0 and result['duplicates']==1 and result['media_updated']==1
    after=database.get_activity(aid)
    assert after['image_url']==IMAGE
    assert {k:v for k,v in before.items() if k!='image_url'}=={k:v for k,v in after.items() if k!='image_url'}
    shown=client.get('/api/v1/activities').json()['items'][0]
    assert shown['done'] is True and shown['image_page_url']==POST and shown['image_method']=='rss'
    assert len(database.get_activities())==1


def test_existing_chosen_image_not_replaced(storage,feed):
    service.save_posts(service.fetch_feed(FEED))
    row=database.get_activities().iloc[0]
    with database.transaction() as c:
        c.execute('UPDATE SourcePosts SET image_url=? WHERE id=?',('https://school.test/chosen.jpg',int(row.source_post_id)))
        c.execute('UPDATE Activities SET image_url=? WHERE id=?',('https://school.test/chosen.jpg',int(row.id)))
    assert store_image(int(row.source_post_id),IMAGE,PAGE,'title_match')==0
    assert database.get_activity(int(row.id))['image_url']=='https://school.test/chosen.jpg'


def test_signed_same_cdn_asset_can_refresh(storage,feed):
    service.save_posts(service.fetch_feed(FEED))
    row=database.get_activities().iloc[0]
    with database.transaction() as c:
        for table in ('SourcePosts','Activities'):
            c.execute(f'UPDATE {table} SET image_url=?',('https://scontent-a.xx.fbcdn.net/asset.jpg?expires=old',))
    new='https://scontent-b.xx.fbcdn.net/asset.jpg?expires=new'
    assert store_image(int(row.source_post_id),new,POST,'rss')==1
    assert database.get_activity(int(row.id))['image_url']==new


def title_reader(url,**kwargs):
    if url==PAGE:
        # Joomla emits a category H1 before the real headline.
        return f'<h1>Danh mục tin</h1><h1 itemprop="headline">{TITLE}</h1><div itemprop="articleBody"><img src="{IMAGE}"/></div>'.encode(),url
    return f'<a href="{PAGE}">Thông báo Seminar: {TITLE}</a>'.encode(),url


def test_title_lookup_finds_exact_official_poster_not_a_stock_image():
    result=lookup_image(TITLE,POST,FEED,reader=title_reader)
    assert result==dict(image_url=IMAGE,image_page_url=PAGE,image_method='title_match')


def test_title_lookup_never_guesses_wrong_headline_or_untrusted_domain():
    def mismatch(url,**kwargs):
        if url==PAGE:
            return f'<h1>Unrelated machine learning seminar</h1><article><img src="{IMAGE}"/></article>'.encode(),url
        return f'<a href="{PAGE}">{TITLE}</a><a href="https://evil.test/image">{TITLE}</a>'.encode(),url
    assert lookup_image(TITLE,POST,FEED,reader=mismatch) is None
    assert not title_matches(TITLE,'Logistic Regression')
    assert not title_matches('Seminar HCMUS','Seminar HCMUS')


def test_failed_lookup_is_nonfatal_and_bounded():
    calls=[]
    def failing(url,**kwargs):
        calls.append(url)
        raise RuntimeError('offline')
    assert lookup_image(TITLE,POST,FEED,reader=failing) is None
    assert len(calls)<=5


def test_recover_endpoint_repairs_feed_image_and_keeps_score(storage,feed):
    service.save_posts(service.fetch_feed(FEED));row=database.get_activities().iloc[0]
    with database.transaction() as c:
        c.execute('UPDATE SourcePosts SET image_url=NULL')
        c.execute('UPDATE Activities SET image_url=NULL')
    r=TestClient(app).post(f'/api/v1/activities/{int(row.id)}/image',json={})
    assert r.status_code==200 and r.json()['image_url']==IMAGE
    assert TestClient(app).post('/api/v1/activities/99999/image',json={}).status_code==404


def test_no_network_on_warehouse_get(storage,feed,monkeypatch):
    service.save_posts(service.fetch_feed(FEED))
    monkeypatch.setattr(service,'fetch_public_bytes',lambda *a,**k:pytest.fail('GET must not fetch remote media'))
    assert TestClient(app).get('/api/v1/activities').status_code==200


def test_unavailable_lookup_has_honest_status_not_server_error(storage,feed,monkeypatch):
    from backend import feed_media
    service.save_posts(service.fetch_feed(FEED));aid=int(database.get_activities().iloc[0].id)
    monkeypatch.setattr(service,'fetch_feed',lambda url,**kwargs:[])
    monkeypatch.setattr(feed_media,'lookup_image',lambda *a,**k:None)
    r=TestClient(app).post(f'/api/v1/activities/{aid}/image',json={})
    assert r.status_code==200 and r.json()['found'] is False
    assert 'Chưa tìm thấy' in r.json()['message']


def test_explicit_image_update_can_replace_expired_other_asset(storage,feed):
    service.save_posts(service.fetch_feed(FEED))
    row=database.get_activities().iloc[0]
    with database.transaction() as c:
        c.execute('UPDATE SourcePosts SET image_url=?',('https://school.test/expired.jpg',))
        c.execute('UPDATE Activities SET image_url=?',('https://school.test/expired.jpg',))
    client=TestClient(app)
    result=client.post(f'/api/v1/activities/{int(row.id)}/image',json={})
    assert result.status_code==200 and result.json()['image_url']==IMAGE
    assert database.get_activity(int(row.id))['image_url']==IMAGE
