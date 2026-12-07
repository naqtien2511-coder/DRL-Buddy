"""Public Joomla category readers for the two requested Mathematics faculty sources."""
import re
import time
from datetime import datetime
from urllib.parse import urljoin, urlsplit, parse_qs
from bs4 import BeautifulSoup
from .article_media import article_image

MATH_SOURCES = (
    ('math_faculty_html', 'Khoa Toán - Tin học: Hoạt động Khoa', 'https://www.math.hcmus.edu.vn/tin-tuc/thong-tin-hoat-dong-khoa'),
    ('math_research_html', 'Khoa Toán - Tin học: Nghiên cứu và học thuật', 'https://www.math.hcmus.edu.vn/tin-tuc/tin-nghien-cuu'),
)


class MathNewsSource:
    def __init__(self, key, name, listing):
        self.key, self.name, self.listing = key, name, listing

    def listing_items(self, html):
        soup = BeautifulSoup(html, 'html.parser')
        out = []
        for row in soup.select('table.category tbody tr, .com-content-category__articles tbody tr'):
            anchor = row.select_one('a[href]')
            if not anchor:
                continue
            url = urljoin(self.listing, anchor['href']).split('#')[0].split('?')[0]
            parsed = urlsplit(url)
            if parsed.hostname != 'www.math.hcmus.edu.vn' or not parsed.path.startswith(urlsplit(self.listing).path + '/'):
                continue
            title = anchor.get_text(' ', strip=True)
            if not title or any(item[0] == url for item in out):
                continue
            date = re.search(r'\b\d{1,2}/\d{1,2}/\d{4}\b', row.get_text(' ', strip=True))
            published = ''
            if date:
                try:
                    published = datetime.strptime(date.group(), '%d/%m/%Y').strftime('%Y-%m-%d')
                except ValueError:
                    pass
            out.append((url, title, published))
        offsets = []
        for anchor in soup.select('a.pagenav[href]'):
            url = urlsplit(urljoin(self.listing, anchor['href']))
            try:
                offset = int(parse_qs(url.query).get('start', ['0'])[0])
            except ValueError:
                continue
            if url.hostname == 'www.math.hcmus.edu.vn' and url.path == urlsplit(self.listing).path and offset > 0:
                offsets.append(offset)
        return out, sorted(set(offsets))

    @staticmethod
    def detail_content(html, url):
        soup = BeautifulSoup(html, 'html.parser')
        body = soup.select_one('[itemprop="articleBody"], .com-content-article__body')
        if body is None:
            return ''  # Never ingest the navigation/footer as a post.
        for node in body.select('script,style,nav,form,.social-share'):
            node.decompose()
        for anchor in body.select('a[href]'):
            target = urljoin(url, anchor['href'])
            if urlsplit(target).scheme in ('http', 'https'):
                anchor.replace_with(anchor.get_text(' ', strip=True) + ' (' + target + ')')
        return body.get_text('\n', strip=True)[:20000]

    def fetch(self, max_pages=2, per_page=50, progress=None, session=None, known_urls=None):
        from .crawler import CrawledPost, CrawlResult, _session, REQUEST_TIMEOUT, DEFAULT_DELAY, MAX_PAGES_HARD_LIMIT
        session = session or _session()
        start, calls, posts, seen, visited = time.time(), 0, [], set(), set()
        pending = [0]
        errors = []
        try:
            for _ in range(max(1, min(int(max_pages), MAX_PAGES_HARD_LIMIT))):
                choices = [n for n in pending if n not in visited]
                if not choices:
                    break
                offset = min(choices)
                visited.add(offset)
                url = self.listing + (f'?start={offset}' if offset else '')
                if progress:
                    progress(f'{self.name}: đang đọc danh sách trang {len(visited)}…')
                response = session.get(url, timeout=REQUEST_TIMEOUT)
                calls += 1
                response.raise_for_status()
                items, offsets = self.listing_items(response.content)
                pending.extend(offsets)
                for url, title, published in items:
                    if url in seen or url in (known_urls or set()):
                        continue
                    seen.add(url)
                    if len(posts) >= max(1, min(int(per_page), 100)):
                        break
                    try:
                        if progress:
                            progress(f'Đang đọc bài mới {len(posts) + 1}: {title[:70]}')
                        time.sleep(DEFAULT_DELAY)
                        response = session.get(url, timeout=REQUEST_TIMEOUT)
                        calls += 1
                        response.raise_for_status()
                        content = self.detail_content(response.content, url)
                        if not content:
                            errors.append('Thiếu nội dung chi tiết')
                            continue
                        posts.append(CrawledPost(source_key=self.key, source_name=self.name, source_url=self.listing,
                            external_id='math-' + urlsplit(url).path.rsplit('/', 1)[-1].split('-')[0], title=title,
                            content=content, url=url, published_at=published, image_url=article_image(response.content,url), organizer='Khoa Toán - Tin học, HCMUS'))
                    except Exception as exc:
                        errors.append(type(exc).__name__)
                if len(posts) >= max(1, min(int(per_page), 100)):
                    break
            note = f'Đọc {len(posts)} bài từ {len(visited)} trang danh sách.'
            if errors:
                note += f' {len(errors)} bài chưa tải được nội dung.'
            return CrawlResult(self.key, self.name, not errors, posts, note, calls, time.time() - start)
        except Exception as exc:
            return CrawlResult(self.key, self.name, False, posts, f'Lỗi đọc nguồn: {type(exc).__name__}: {exc}', calls, time.time() - start)


def ensure_sources(db_path=None):
    from . import database
    for key, name, url in MATH_SOURCES:
        database.create_source(name, url, source_type=key, connection_status='AUTO_CRAWL', db_path=db_path)
