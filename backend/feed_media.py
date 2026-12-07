"""Conservative image recovery: never substitute unrelated stock/research images.
Network happens only during explicit import/image lookup, never warehouse GETs.
"""
import re
import time
import unicodedata
from urllib.parse import urljoin, urlsplit

from bs4 import BeautifulSoup
from drl import database
from drl.article_media import article_image, safe_image_url


def store_image(post_id, image, page_url, method, *, db_path=None, replace=False):
    image = safe_image_url(image, page_url or '')
    if not image:
        return 0
    with database.transaction(db_path) as conn:
        row = conn.execute('SELECT image_url FROM SourcePosts WHERE id=?', (post_id,)).fetchone()
        if not row:
            return 0
        old = row['image_url'] or ''
        # Refresh signed CDN URLs for the SAME asset, never replace a chosen photo.
        same_asset = bool(safe_image_url(old) and urlsplit(old).path == urlsplit(image).path and
                          (urlsplit(old).hostname or '').endswith('.fbcdn.net') and
                          (urlsplit(image).hostname or '').endswith('.fbcdn.net'))
        if old and not same_asset and not replace:
            # A legacy Activities row may still be blank even if its post isn't.
            cur=conn.execute("UPDATE Activities SET image_url=? WHERE source_post_id=? AND COALESCE(image_url,'')=''", (old, post_id))
            return int(cur.rowcount>0)
        changed = int(old != image)
        conn.execute('UPDATE SourcePosts SET image_url=?,image_page_url=?,image_method=? WHERE id=?',
                     (image, page_url, method, post_id))
        if replace:
            conn.execute('UPDATE Activities SET image_url=? WHERE source_post_id=?', (image, post_id))
        else:
            conn.execute("UPDATE Activities SET image_url=? WHERE source_post_id=? AND (COALESCE(image_url,'')='' OR image_url=?)", (image,post_id,old))
        return changed


def words(text):
    text = unicodedata.normalize('NFD', str(text or '').lower().replace('đ','d'))
    text = ''.join(c for c in text if not unicodedata.combining(c))
    stop = {'thong','bao','seminar','hoi','thao','khoa','hoc','toan','tin','truong','dai','hcmus','the','of','for','and','a','bo','mon','xac','suat','thong','ke'}
    return {w for w in re.findall(r'[a-z0-9]+',text) if len(w)>1 and w not in stop}


def title_matches(original, candidate):
    a,b=words(original),words(candidate)
    return len(a)>=4 and len(a & b)>=4 and len(a & b)/len(a)>=.72 and len(a & b)/max(1,len(b))>=.5


def official(url):
    try:
        host = (urlsplit(url).hostname or '').lower()
        return host=='hcmus.edu.vn' or host.endswith('.hcmus.edu.vn')
    except ValueError:
        return False


def lookup_image(title, post_url='', source_url='', *, reader=None, budget=12):
    """Title lookup over live institutional catalog pages, then matching articles.
    The mathematical faculty feeds have official copies; other arbitrary domains
    are not silently trusted. At most 5 small HTTP reads, with a global deadline.
    """
    from backend.extension_service import fetch_public_bytes
    from drl.math_crawler import MATH_SOURCES
    if len(words(title)) < 4:
        return None
    reader = reader or fetch_public_bytes
    deadline = time.monotonic()+budget
    visited=set()
    def read(url):
        if url in visited or len(visited)>=5 or time.monotonic()>=deadline:
            return None
        visited.add(url)
        try:
            payload, final = reader(url, max_bytes=1_000_000, budget=min(3,max(.1,deadline-time.monotonic())), accept='text/html', institutional=True)
            if not official(final): return None
            return BeautifulSoup(payload,'html.parser'), final
        except Exception:
            return None  # Lookup failure must never invalidate a saved activity.
    def extract(soup, url):
        headings=soup.select('h1, .page-header h2, meta[property="og:title"]')
        if not any(title_matches(title, heading.get('content') or heading.get_text(' ',strip=True)) for heading in headings[:16]):
            return None
        image=article_image(str(soup),url,'[itemprop="articleBody"],.com-content-article__body,article,.entry-content')
        if not image or re.search(r'logo|avatar|favicon|default|placeholder', urlsplit(image).path,re.I): return None
        return dict(image_url=image,image_page_url=url,image_method='title_match')
    if official(post_url):
        page=read(post_url)
        if page:
            result=extract(*page)
            if result:return result
    # Only search the math catalog if the source/title identifies this faculty.
    context=(str(source_url)+' '+str(post_url)+' '+str(title)).lower()
    math_context=any(s in context for s in ('math.hcmus.edu.vn','khoatoantinhoc','toantinhoc','kaz5wopedjoyjcfw','t7gm0hv4pxdmrerl','seminar','toán','thống kê'))
    if not math_context:
        return None
    candidates=[]
    for _,_,listing in reversed(MATH_SOURCES):
        page=read(listing)
        if not page:continue
        soup,base=page
        for a in soup.select('a[href]'):
            url=urljoin(base,a['href']).split('#')[0]
            if official(url) and title_matches(title,a.get_text(' ',strip=True)) and url not in candidates:
                candidates.append(url)
        if candidates:break
    for url in candidates[:2]:
        page=read(url)
        if page:
            result=extract(*page)
            if result:return result
    return None


def recover_activity_image(activity_id, db_path=None):
    row=database.get_activity(activity_id,db_path)
    if not row:return None
    post=database.get_post(row.get('source_post_id'),db_path) if row.get('source_post_id') else {}
    if not post:
        return None
    # Try the original feed first: repair older imports without searching at all.
    conn=database.get_connection(db_path)
    try:
        source=conn.execute('SELECT * FROM Sources WHERE id=?',(post.get('source_id'),)).fetchone()
    finally:
        conn.close()
    source=dict(source) if source else {}
    from backend.extension_service import fetch_feed
    if source.get('source_type')=='rss-extension' or 'rss' in str(post.get('fetch_method') or '').lower():
        try:
            for rec in fetch_feed(source.get('url') or '', budget=6, enrich=False):
                # URL equality is stronger than fuzzy title equality for feed media.
                if rec['url']==post.get('url') and rec.get('image_url'):
                    image=dict(image_url=rec['image_url'],image_page_url=rec['url'],image_method='rss')
                    store_image(post['id'],rec['image_url'],rec['url'],'rss',db_path=db_path,replace=True)
                    saved=database.get_post(post['id'],db_path)
                    return {k:saved.get(k) for k in ('image_url','image_page_url','image_method')}
        except Exception:pass
    image=lookup_image(row.get('title'),post.get('url') or '',source.get('url') or '',budget=8)
    if image and post:
        store_image(post['id'],image['image_url'],image['image_page_url'],image['image_method'],db_path=db_path,replace=True)
        saved=database.get_post(post['id'],db_path)
        return {k:saved.get(k) for k in ('image_url','image_page_url','image_method')}
    return image
