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
        unique, duplicates = [], 0
        seen_urls, seen_hashes = set(), set()
        conn = database.get_connection(db_path)
        try:
            for rec in records:
                raw = (rec['title'] + '\n\n' + rec['content']).strip()
                digest = database.content_hash(raw)
                url = rec['url']
                exists = conn.execute('SELECT id FROM SourcePosts WHERE url = ? OR content_hash = ? LIMIT 1', (url, digest)).fetchone()
                if exists or url in seen_urls or digest in seen_hashes:
                    duplicates += 1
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
        errors = result.get('errors', [])
        return {'ok': not (errors and not result.get('n_posts')), 'inserted': result.get('n_posts', 0),
                'duplicates': duplicates, 'activities': result.get('n_activities', 0), 'errors': errors,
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


def fetch_feed(url: str) -> list[dict]:
    """Bounded XML-only fetch with redirect validation and DNS-pinned connections."""
    import urllib3
    from drl.rss_crawler import is_retired_source
    started = time.monotonic()
    for attempt in range(4):
        if is_retired_source({'url': url}):
            raise HTTPException(410, 'Nguồn RSS này đã được gỡ khỏi ứng dụng theo yêu cầu. Các bài đã lưu vẫn được giữ nguyên.')
        u, ip, port = _public_target(url)
        options = {'port': port, 'timeout': urllib3.Timeout(connect=4, read=8), 'maxsize': 1}
        if u.scheme == 'https':
            pool = urllib3.HTTPSConnectionPool(ip, server_hostname=u.hostname, assert_hostname=u.hostname, cert_reqs='CERT_REQUIRED', **options)
        else:
            pool = urllib3.HTTPConnectionPool(ip, **options)
        response = None
        try:
            target = urlunsplit(('', '', u.path or '/', u.query, ''))
            response = pool.request('GET', target, headers={'Host': u.netloc, 'User-Agent': 'SmartDRL-Feed/1.1', 'Accept': 'application/rss+xml,application/atom+xml,application/xml,text/xml', 'Accept-Encoding': 'identity'}, redirect=False, preload_content=False, retries=False)
            if response.status in (301, 302, 303, 307, 308):
                if attempt == 3 or not response.headers.get('Location'):
                    raise HTTPException(422, 'Feed chuyển hướng quá nhiều lần.')
                url = urljoin(url, response.headers['Location'])
                continue
            if response.status != 200:
                raise HTTPException(422, f'Không tải được feed (HTTP {response.status}).')
            chunks, size = [], 0
            while True:
                chunk = response.read(65536, decode_content=False)
                if not chunk: break
                chunks.append(chunk); size += len(chunk)
                if size > 2_000_000 or time.monotonic() - started > 20:
                    raise HTTPException(413, 'Feed quá lớn hoặc tải quá lâu (tối đa 2 MB).')
            body = b''.join(chunks)
            xml_probe = body.upper().replace(b'\x00', b'')
            if b'<!DOCTYPE' in xml_probe or b'<!ENTITY' in xml_probe:
                raise HTTPException(422, 'Không hỗ trợ XML có DTD/entity.')
            try: root = ET.fromstring(body)
            except ET.ParseError: raise HTTPException(422, 'URL không trả về RSS / Atom XML hợp lệ.') from None
            local = lambda tag: tag.rsplit('}', 1)[-1].lower()
            if local(root.tag) not in ('rss', 'feed', 'rdf'):
                raise HTTPException(422, 'Chỉ hỗ trợ RSS / Atom, không phải trang Facebook hay HTML.')
            records = []
            for item in root.iter():
                if local(item.tag) not in ('item', 'entry'): continue
                fields = {}
                for child in item:
                    key = local(child.tag)
                    text = ''.join(child.itertext()).strip()
                    if key == 'link':
                        if child.get('rel', 'alternate') == 'alternate': fields['link'] = child.get('href') or text
                    elif key in ('title', 'description', 'summary', 'content', 'encoded'):
                        fields[key] = text
                link = urljoin(url, fields.get('link', ''))
                if not fields.get('link') or urlsplit(link).scheme not in ('https', 'http'): continue
                content = crawler.html_to_text(fields.get('content') or fields.get('encoded') or fields.get('description') or fields.get('summary') or '')
                title = crawler.html_to_text(fields.get('title') or '')
                text = (title + '\n' + content).strip()[:20000]
                if text: records.append(record_for_post(url, link, text, 'rss-extension'))
                if len(records) >= 100: break
            if not records: raise HTTPException(422, 'Feed chưa có mục nào chứa nội dung và liên kết.')
            return records
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(422, 'Không tải được feed. Kiểm tra đường dẫn XML và kết nối.') from None
        finally:
            if response: response.close()
            pool.close()
    raise HTTPException(422, 'Không tải được feed.')
