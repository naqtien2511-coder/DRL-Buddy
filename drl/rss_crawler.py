"""Bounded public RSS readers. Feed URLs are a server-side allowlisted catalog."""
import hashlib
import time
from datetime import timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as ET

from bs4 import BeautifulSoup
from .article_media import safe_image_url,article_image

# The user removed this feed. Keep its identity only to retire saved rows
# without deleting their posts, activities, attendance or source attribution.
RETIRED_RSS_SOURCES = (
    ('math_youth_rss', 'Đoàn Khoa – Liên Chi Hội Toán - Tin học (RSS)',
     'https://rss.app/feeds/T7gM0hv4pxdmRErl.xml'),
)
RSS_SOURCES = ()


def is_retired_source(row):
    """Recognize saved/queued identities, including older source-type aliases."""
    # Explicit manual imports are not an unattended catalog source.
    if row.get('source_key') == 'rss-extension' or row.get('source_type') == 'rss-extension':
        return False
    retired_keys = {s[0] for s in RETIRED_RSS_SOURCES}
    if row.get('source_key') in retired_keys or row.get('source_type') in retired_keys:
        return True
    retired_urls = {(urlsplit(s[2]).hostname, urlsplit(s[2]).path.rstrip('/'))
                    for s in RETIRED_RSS_SOURCES}
    for field in ('source_url', 'url'):
        try:
            parsed = urlsplit(str(row.get(field) or ''))
            if (parsed.hostname, parsed.path.rstrip('/')) in retired_urls:
                return True
        except ValueError:
            pass
    return False


def retire_removed_sources(db_path=None):
    """Idempotent soft retirement; never cascade-delete the user's history."""
    from . import database
    with database.transaction(db_path) as conn:
        rows = conn.execute('SELECT id, source_type, url, connection_status FROM Sources').fetchall()
        for row in rows:
            if is_retired_source(dict(row)) and row['connection_status'] != 'REMOVED_BY_USER':
                conn.execute("UPDATE Sources SET connection_status='REMOVED_BY_USER' WHERE id=?",
                             (row['id'],))

MAX_FEED_BYTES = 4 * 1024 * 1024
CONTENT_NS = '{http://purl.org/rss/1.0/modules/content/}encoded'


def clean_html(value, base):
    soup = BeautifulSoup(value or '', 'html.parser')
    for node in soup.select('script,style,iframe,object,form,img'):
        node.decompose()
    for anchor in soup.select('a[href]'):
        target = urljoin(base, anchor['href'])
        label = anchor.get_text(' ', strip=True)
        if urlsplit(target).scheme in ('http', 'https'):
            anchor.replace_with(label if label == target else f'{label} ({target})')
    return soup.get_text('\n', strip=True)[:30000]


def parse_feed(payload):
    if isinstance(payload, str):
        payload = payload.encode('utf-8')
    if len(payload) > MAX_FEED_BYTES:
        raise ValueError('RSS vượt giới hạn dung lượng')
    if b'<!DOCTYPE' in payload.upper() or b'<!ENTITY' in payload.upper():
        raise ValueError('RSS chứa khai báo XML không được hỗ trợ')
    root = ET.fromstring(payload)
    if root.tag != 'rss' or root.find('channel') is None:
        raise ValueError('Nguồn chưa trả về RSS 2.0 hợp lệ')
    return root.find('channel').findall('item')


class RssFeedSource:
    def __init__(self, key, name, listing):
        self.key, self.name, self.listing = key, name, listing

    def fetch(self, max_pages=1, per_page=50, progress=None, session=None, known_urls=None):
        from .crawler import CrawledPost, CrawlResult, _session, REQUEST_TIMEOUT
        started, calls = time.time(), 0
        posts, seen = [], set()
        try:
            if progress:
                progress(f'{self.name}: đang đọc RSS…')
            session = session or _session()
            calls += 1
            response = session.get(self.listing, timeout=REQUEST_TIMEOUT)
            response.raise_for_status()
            entries = parse_feed(response.content)
            limit = max(1, min(int(per_page), 100))
            for item in entries:
                url = (item.findtext('link') or '').strip().split('#')[0]
                parsed = urlsplit(url)
                if parsed.scheme not in ('http', 'https') or not parsed.hostname:
                    continue
                if url in seen or url in (known_urls or set()):
                    continue
                seen.add(url)
                title = clean_html(item.findtext('title'), url)
                content_html=item.findtext(CONTENT_NS) or item.findtext('description') or ''
                content = clean_html(content_html, url)
                image=article_image(content_html,url,'body')
                for node in item.iter():
                    if node.tag.endswith(('}content','}thumbnail')) or node.tag=='enclosure':
                        candidate=safe_image_url(node.get('url'),url)
                        if candidate and (node.tag!='enclosure' or (node.get('type') or '').startswith('image/')):
                            image=candidate;break
                if not title or not content:
                    continue
                published = ''
                try:
                    dt = parsedate_to_datetime(item.findtext('pubDate') or '')
                    if dt.tzinfo is None:
                        dt = dt.replace(tzinfo=timezone.utc)
                    published = dt.astimezone(timezone.utc).isoformat()
                except (TypeError, ValueError, OverflowError):
                    pass
                identity = (item.findtext('guid') or url).strip()
                external_id = self.key + ':' + hashlib.sha256(identity.encode()).hexdigest()
                posts.append(CrawledPost(source_key=self.key, source_name=self.name,
                    source_url=self.listing, external_id=external_id, title=title,
                    content=content, url=url, published_at=published, image_url=image,
                    organizer='Đoàn Khoa – Liên Chi Hội Khoa Toán - Tin học, HCMUS'))
                if len(posts) >= limit:
                    break
            note = f'Đọc {len(posts)} bài mới từ RSS; không cần đăng nhập Facebook.'
            return CrawlResult(self.key, self.name, True, posts, note, calls, time.time()-started)
        except Exception as exc:
            code = getattr(getattr(exc, 'response', None), 'status_code', None)
            note = (f'RSS trả HTTP {code}; kiểm tra feed hoặc hạn mức RSS.app.' if code
                    else 'Chưa đọc được RSS. Kiểm tra kết nối, định dạng hoặc hạn mức RSS.app rồi thử lại.')
            return CrawlResult(self.key, self.name, False, posts, note, calls, time.time()-started)


def ensure_sources(db_path=None):
    from . import database
    retire_removed_sources(db_path)
    for key, name, url in RSS_SOURCES:
        database.create_source(name, url, source_type=key, connection_status='AUTO_CRAWL', db_path=db_path)
