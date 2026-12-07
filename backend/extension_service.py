"""Additive extension ingest adapter; the existing DRL extractors and DB stay unchanged."""
from __future__ import annotations

import ipaddress
import socket
import threading
import time
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit, urlunsplit
from xml.etree import ElementTree as ET

from fastapi import HTTPException
from drl import crawler, database, nlp_engine

_INGEST_LOCK = threading.Lock()  # Single-process app: serialize duplicate-check + existing save pipeline.


def facebook_url(value: str, post: bool = False) -> str:
    try:
        u = urlsplit(value.strip())
        host = (u.hostname or '').lower()
        if u.scheme not in ('http', 'https') or u.username or u.password or not (host == 'facebook.com' or host.endswith('.facebook.com')):
            raise ValueError()
        if host in ('l.facebook.com', 'lm.facebook.com') or u.port not in (None, 80, 443):
            raise ValueError()
        path = '/' + '/'.join(part for part in u.path.split('/') if part)
        query = parse_qs(u.query)
        import re
        fragment = u.fragment if re.fullmatch(r'post-[a-f0-9]{64}', u.fragment) else ''
        if query.get('story_fbid') and query.get('id'):
            path = '/permalink.php'
            search = urlencode({'story_fbid': query['story_fbid'][0], 'id': query['id'][0]})
        else:
            search = urlencode({'fbid': query['fbid'][0]}) if query.get('fbid') else ''
            if post and not (re.search(r'/(posts|permalink|videos|photo)/[^/]+', path) or query.get('fbid') or fragment):
                raise ValueError()
        return urlunsplit(('https', 'www.facebook.com', path, search, fragment))
    except (ValueError, TypeError):
        raise HTTPException(422, 'URL Facebook không hợp lệ hoặc không phải liên kết bài đăng.') from None


def record_for_post(source_url: str, post_url: str, content: str, kind: str) -> dict:
    title = content.splitlines()[0].strip()[:200]
    # Preserve the deadline recognized by the existing NLP reader: the legacy
    # crawler accepts structured deadlines but otherwise only uses event_details.
    times = nlp_engine.ExtractionResult()
    nlp_engine.extract_time_info(content, times)
    return {
        'source_key': kind, 'source_name': 'Facebook qua Smart DRL Extension' if kind == 'facebook-worker' else 'RSS / Atom',
        'source_url': source_url, 'url': post_url, 'title': title, 'content': content,
        'registration_deadline': times.registration_deadline or '',
    }


def save_posts(records: list[dict], db_path=None) -> dict:
    """Dedup only this NEW import path; do not change the legacy crawler's policy."""
    with _INGEST_LOCK:
        unique, duplicates, media_updated = [], 0, 0
        seen_urls, seen_hashes = set(), set()
        conn = database.get_connection(db_path)
        try:
            for rec in records:
                raw = (rec['title'] + '\n\n' + rec['content']).strip()
                digest = database.content_hash(raw)
                url = rec['url']
                exists = conn.execute('SELECT id FROM SourcePosts WHERE url = ? OR content_hash = ? ORDER BY (url = ?) DESC LIMIT 1', (url, digest, url)).fetchone()
                if exists or url in seen_urls or digest in seen_hashes:
                    duplicates += 1
                    if exists:
                        from backend.feed_media import store_image
                        media_updated += store_image(exists['id'], rec.get('image_url'), rec.get('image_page_url') or rec.get('url'), rec.get('image_method') or ('rss' if rec.get('source_key')=='rss-extension' else 'source'), db_path=db_path)
                else:
                    unique.append(rec); seen_urls.add(url); seen_hashes.add(digest)
        finally:
            conn.close()
        # Same NLP + event-detail extraction + estimated score policy as current app.
        # Incomplete/past posts remain inspectable, just like manual paste ingest.
        result = crawler.save_crawled_posts(unique, db_path=db_path, skip_past=False, require_complete=False) if unique else {}
        # A user-triggered extension/feed import is not an unattended crawler.
        # Only new adapter-owned source types are relabeled; existing school/OSA sources stay as-is.
        with database.transaction(db_path) as conn:
            from drl.rss_crawler import is_retired_source
            for source_url in {r['source_url'] for r in unique if not is_retired_source(r)}:
                conn.execute("UPDATE Sources SET connection_status = 'MANUAL_ONLY (Chrome Extension / Feed)' WHERE url = ? AND source_type IN ('facebook-worker', 'rss-extension')", (source_url,))
        # Persist provenance for newly saved images, and make an explicitly
        # re-imported, formerly retired URL a MANUAL feed (never re-register it).
        with database.transaction(db_path) as conn:
            for rec in records:
                if rec.get('source_key') != 'rss-extension': continue
                conn.execute("UPDATE Sources SET source_type='rss-extension', connection_status='MANUAL_ONLY (Chrome Extension / Feed)' WHERE url=?", (rec['source_url'],))
                from drl.article_media import safe_image_url
                image = safe_image_url(rec.get('image_url'), rec.get('url') or '')
                if image:
                    conn.execute("UPDATE SourcePosts SET image_page_url=?,image_method=? WHERE url=? AND image_url=?", (rec.get('image_page_url') or rec['url'],rec.get('image_method') or 'rss',rec['url'],image))
        errors = result.get('errors', [])
        return {'ok': not (errors and not result.get('n_posts')), 'inserted': result.get('n_posts', 0),
                'duplicates': duplicates, 'media_updated': media_updated, 'activities': result.get('n_activities', 0), 'errors': errors,
                'message': 'Đã xử lý dữ liệu. Điểm/tiêu chí vẫn là dự kiến, cần đối chiếu quy chế.'}


def _public_target(url: str):
    """Resolve once, reject non-public addresses; the HTTP pool connects to that IP."""
    try:
        u = urlsplit(url)
        if u.scheme not in ('http', 'https') or not u.hostname or u.username or u.password or u.port not in (None, 80, 443):
            raise ValueError()
        port = u.port or (443 if u.scheme == 'https' else 80)
        addresses = socket.getaddrinfo(u.hostname, port, type=socket.SOCK_STREAM)
        ips = [item[4][0] for item in addresses]
        if not ips or any(not ipaddress.ip_address(ip).is_global for ip in ips):
            raise ValueError()
        return u, ips[0], port
    except (ValueError, OSError):
        raise HTTPException(422, 'Feed phải là URL HTTP(S) công khai, không dùng IP nội bộ hoặc cổng tùy ý.') from None


def fetch_public_bytes(url, *, max_bytes=2_000_000, budget=20, accept='application/rss+xml,application/atom+xml,application/xml,text/xml', institutional=False):
    """DNS-pinned HTTP, bounded redirects/body/time; shared by feed and image lookup."""
    import urllib3
    started = time.monotonic()
    for attempt in range(4):
        if institutional:
            host = (urlsplit(url).hostname or '').lower()
            if host != 'hcmus.edu.vn' and not host.endswith('.hcmus.edu.vn'):
                raise HTTPException(422, 'Ảnh đối chiếu phải từ bài viết chính thức của HCMUS.')
        remaining = budget - (time.monotonic() - started)
        if remaining <= 0:
            raise HTTPException(422, 'Nguồn phản hồi quá lâu. Bạn thử lại sau nhé.')
        u, ip, port = _public_target(url)
        options = {'port': port, 'timeout': urllib3.Timeout(total=remaining, connect=min(4,remaining), read=min(8,remaining)), 'maxsize': 1}
        if u.scheme == 'https':
            pool = urllib3.HTTPSConnectionPool(ip, server_hostname=u.hostname, assert_hostname=u.hostname, cert_reqs='CERT_REQUIRED', **options)
        else:
            pool = urllib3.HTTPConnectionPool(ip, **options)
        response = None
        try:
            target = urlunsplit(('', '', u.path or '/', u.query, ''))
            response = pool.request('GET', target, headers={'Host': u.netloc, 'User-Agent': 'SmartDRL-Feed/1.2', 'Accept': accept, 'Accept-Encoding': 'identity'}, redirect=False, preload_content=False, retries=False)
            if response.status in (301, 302, 303, 307, 308):
                if attempt == 3 or not response.headers.get('Location'):
                    raise HTTPException(422, 'Nguồn chuyển hướng quá nhiều lần.')
                url = urljoin(url, response.headers['Location'])
                continue
            if response.status != 200:
                raise HTTPException(422, f'Không tải được nguồn (HTTP {response.status}).')
            chunks, size = [], 0
            while True:
                chunk = response.read(65536, decode_content=False)
                if not chunk: break
                chunks.append(chunk); size += len(chunk)
                if size > max_bytes:
                    raise HTTPException(422, 'Nguồn quá lớn, chưa thể đọc an toàn. Feed tối đa 2 MB.')
                if time.monotonic() - started > budget:
                    raise HTTPException(422, 'Nguồn phản hồi quá lâu. Bạn thử lại sau nhé.')
            return b''.join(chunks), url
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(422, 'Không tải được nguồn. Kiểm tra đường dẫn và kết nối.') from None
        finally:
            if response is not None: response.close()
            pool.close()
    raise HTTPException(422, 'Không tải được nguồn.')


def fetch_feed(url: str, *, budget=15, enrich=True) -> list[dict]:
    """Manual imports remain allowed; retirement only removes unattended catalog scans."""
    from datetime import timezone
    from email.utils import parsedate_to_datetime
    from drl.article_media import feed_item_image
    from drl.rss_crawler import clean_html
    # Do not store tracking parameters as distinct copies of one RSS.app source.
    parsed = urlsplit(url.strip())
    if parsed.hostname == 'rss.app':
        url = urlunsplit((parsed.scheme, parsed.netloc, parsed.path, '', ''))
    body, final_url = fetch_public_bytes(url, budget=budget)
    xml_probe = body.upper().replace(b'\x00', b'')
    if b'<!DOCTYPE' in xml_probe or b'<!ENTITY' in xml_probe:
        raise HTTPException(422, 'Không hỗ trợ XML có DTD/entity.')
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        raise HTTPException(422, 'URL không trả về RSS / Atom XML hợp lệ.') from None
    local = lambda tag: tag.rsplit('}', 1)[-1].lower()
    if local(root.tag) not in ('rss', 'feed', 'rdf'):
        raise HTTPException(422, 'Chỉ hỗ trợ RSS / Atom, không phải trang Facebook hay HTML.')
    channel = root.find('channel') if local(root.tag) == 'rss' else root
    source_name = clean_html(channel.findtext('title') if channel is not None else '', url)[:200]
    records = []
    for item in root.iter():
        if local(item.tag) not in ('item', 'entry'): continue
        fields = {}
        for child in item:
            key = local(child.tag)
            text = ''.join(child.itertext()).strip()
            if key == 'link':
                if child.get('rel', 'alternate') == 'alternate': fields['link'] = child.get('href') or text
            elif key in ('title', 'description', 'summary', 'content', 'encoded', 'pubdate', 'published', 'updated', 'creator'):
                # media:content has URL metadata, not article text.
                if key == 'content' and child.get('url'): continue
                if child.get('type') == 'xhtml':
                    text = ''.join(ET.tostring(c, encoding='unicode') for c in child)
                fields[key] = text
        link = urljoin(final_url, fields.get('link', ''))
        try:
            if not fields.get('link') or urlsplit(link).scheme not in ('https', 'http'): continue
        except ValueError:
            continue
        content_html = fields.get('content') or fields.get('encoded') or fields.get('description') or fields.get('summary') or ''
        title = clean_html(fields.get('title') or '', link)
        content = clean_html(content_html, link)
        text = (title + '\n' + content).strip()[:20000]
        if text:
            record = record_for_post(url, link, text, 'rss-extension')
            record['title'] = title[:200] or record['title']
            record['image_url'] = feed_item_image(item, content_html, link)
            record['source_name'] = source_name or 'RSS / Atom'
            record['organizer'] = fields.get('creator') or ''
            published = fields.get('pubdate') or fields.get('published') or fields.get('updated') or ''
            try:
                dt = parsedate_to_datetime(published)
                record['published_at'] = dt.replace(tzinfo=dt.tzinfo or timezone.utc).astimezone(timezone.utc).isoformat()
            except (TypeError, ValueError, OverflowError):
                try:
                    from datetime import datetime
                    record['published_at'] = datetime.fromisoformat(published.replace('Z','+00:00')).isoformat()
                except ValueError: pass
            records.append(record)
        if len(records) >= 100: break
    if not records:
        raise HTTPException(422, 'Feed chưa có mục nào chứa nội dung và liên kết.')
    # Most RSS.app items already contain media. Only bounded missing-image
    # lookups are needed, using the untouched original title.
    from backend.feed_media import lookup_image
    attempts = 0
    for record in records:
        if not enrich or record.get('image_url') or attempts >= 2: continue
        attempts += 1
        found = lookup_image(record['title'], record['url'], record['source_url'], budget=4)
        if found: record.update(found)
    return records
