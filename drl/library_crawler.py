"""Bounded public Drupal news reader for the HCMUS Library. No login or bypass."""
import re
import time
from datetime import datetime
from urllib.parse import urljoin,urlsplit,parse_qs,urlencode
from bs4 import BeautifulSoup
from .article_media import safe_image_url,article_image

LIBRARY_SOURCES=(('library_news_html','Thư viện HCMUS – Tin tức','https://glib.hcmus.edu.vn/vi/news'),)


def canonical(url):
    p=urlsplit(url)
    return p._replace(path=p.path.replace('/index.php/','/'),fragment='',query='').geturl().rstrip('/')


class LibraryNewsSource:
    key,name,listing=LIBRARY_SOURCES[0]
    host='glib.hcmus.edu.vn'

    def listing_items(self,html):
        soup=BeautifulSoup(html,'html.parser');out=[];seen=set();pages=set()
        for a in soup.select('h2 a[href],h3 a[href],h4 a[href],.views-field-title a[href]'):
            url=canonical(urljoin(self.listing,a['href']));p=urlsplit(url)
            if p.scheme!='https' or p.hostname!=self.host or not re.match(r'^/(?:vi/)?(?:node/\d+|news/[^/]+)$',p.path):continue
            title=a.get_text(' ',strip=True)
            if not title or url in seen:continue
            seen.add(url)
            row=a.find_parent(class_=lambda c:c and ('views-row' in c or 'news-item' in c)) or a.parent.parent
            image=''
            for img in row.select('img'):
                image=safe_image_url(img.get('data-src') or img.get('src'),self.listing)
                if image:break
            # Listing date is publication metadata, never the event date.
            published='';m=re.search(r'\b\d{1,2}/\d{1,2}/\d{4}\b',row.get_text(' ',strip=True))
            if m:
                try:published=datetime.strptime(m.group(),'%d/%m/%Y').date().isoformat()
                except ValueError:pass
            out.append(dict(url=url,title=title,published_at=published,image_url=image))
        for a in soup.select('.pager a[href],nav.pager a[href]'):
            p=urlsplit(urljoin(self.listing,a['href']))
            try:page=int(parse_qs(p.query).get('page',['0'])[0])
            except ValueError:continue
            if p.hostname==self.host and p.path.replace('/index.php/','/')=='/vi/news' and 0<page<100:pages.add(page)
        return out,sorted(pages)

    @staticmethod
    def detail_content(html,url):
        soup=BeautifulSoup(html,'html.parser')
        body=soup.select_one('article .field--name-body, .node__content .field--name-body, .field--name-body, [itemprop="articleBody"]')
        if body is None:return ''
        for node in body.select('script,style,nav,form,iframe,.comment-wrapper,.social-share'):node.decompose()
        for a in body.select('a[href]'):
            target=urljoin(url,a['href'])
            if urlsplit(target).scheme in ('http','https'):a.replace_with(a.get_text(' ',strip=True)+' ('+target+')')
        return body.get_text('\n',strip=True)[:24000]

    def fetch(self,max_pages=2,per_page=50,progress=None,session=None,known_urls=None):
        from .crawler import CrawledPost,CrawlResult,_session,REQUEST_TIMEOUT,DEFAULT_DELAY,MAX_PAGES_HARD_LIMIT
        session=session or _session();started=time.time();calls=0;posts=[];seen=set();visited=set();pending={0};errors=[]
        known={canonical(u) for u in (known_urls or set())};limit=max(1,min(int(per_page),100))
        try:
            for _ in range(max(1,min(int(max_pages),MAX_PAGES_HARD_LIMIT))):
                choices=pending-visited
                if not choices:break
                page=min(choices);visited.add(page)
                if progress:progress(f'Thư viện HCMUS: đang đọc trang {page+1}…')
                calls+=1;r=session.get(self.listing+('?' + urlencode({'page':page}) if page else ''),timeout=REQUEST_TIMEOUT);r.raise_for_status()
                items,pages=self.listing_items(r.content);pending.update(pages)
                if not items:errors.append('Không tìm thấy cấu trúc danh sách bài; cần kiểm tra nguồn.')
                for item in items:
                    url=item['url']
                    if url in known or url in seen:continue
                    seen.add(url)
                    if len(posts)>=limit:break
                    try:
                        time.sleep(DEFAULT_DELAY);calls+=1;r=session.get(url,timeout=REQUEST_TIMEOUT);r.raise_for_status()
                        content=self.detail_content(r.content,url)
                        if not content:errors.append('Không tìm thấy nội dung chi tiết.');continue
                        posts.append(CrawledPost(source_key=self.key,source_name=self.name,source_url=self.listing,
                            external_id='library:'+urlsplit(url).path,title=item['title'],content=content,url=url,
                            published_at=item['published_at'],image_url=article_image(r.content,url) or item['image_url'],
                            organizer='Thư viện Trường Đại học Khoa học tự nhiên, ĐHQG-HCM'))
                    except Exception as exc:errors.append(type(exc).__name__)
                if len(posts)>=limit:break
            message=f'Đọc {len(posts)} bài mới từ Thư viện HCMUS.'
            if errors:message+=f' {len(errors)} lỗi/khối nội dung chưa đọc được; không tự tạo bài thay thế.'
            return CrawlResult(self.key,self.name,not errors,posts,message,calls,time.time()-started)
        except Exception as exc:
            status=getattr(getattr(exc,'response',None),'status_code',None)
            return CrawlResult(self.key,self.name,False,posts,f'Chưa đọc được Thư viện HCMUS ({"HTTP "+str(status) if status else type(exc).__name__}). Không vượt chặn truy cập; có thể thử lại sau.',calls,time.time()-started)


def ensure_sources(db_path=None):
    from . import database
    for key,name,url in LIBRARY_SOURCES:database.create_source(name,url,source_type=key,connection_status='AUTO_CRAWL',db_path=db_path)
