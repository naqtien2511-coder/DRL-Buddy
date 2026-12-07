"""Source-provided image URLs only. No image proxy, arbitrary fetch or HTML rendering."""
import ipaddress
import re
from urllib.parse import urljoin, urlsplit
from bs4 import BeautifulSoup


def safe_image_url(value, base=''):
    if not isinstance(value,str) or not value.strip() or len(value)>2048:
        return ''
    try:
        url=urljoin(base,value.strip());p=urlsplit(url)
        if p.scheme not in ('http','https') or not p.hostname or p.username or p.password:
            return ''
        host=p.hostname.lower()
        if host=='localhost' or host.endswith(('.localhost','.local','.internal')) or '.' not in host:
            return ''
        try:
            if not ipaddress.ip_address(host).is_global:return ''
        except ValueError:pass
        if p.port not in (None,80,443):return ''
        if re.search(r'\.(?:svg|ico)(?:$|[?#])',url,re.I):return ''
        return url
    except (ValueError,TypeError):return ''


def article_image(html,base,selectors='article,.field--name-body,[itemprop="articleBody"],.entry-content'):
    soup=BeautifulSoup(html or '', 'html.parser')
    for node in soup.select('meta[property="og:image"],meta[name="twitter:image"]'):
        url=safe_image_url(node.get('content'),base)
        if url:return url
    body=soup.select_one(selectors)
    if body is None:
        if selectors=='body':body=soup
        else:return ''
    for node in body.select('img'):
        if any(word in (str(node.get('class',''))+' '+str(node.get('alt',''))).lower() for word in ('logo','avatar','icon')):continue
        if any(str(node.get(k,'')).isdigit() and int(node[k])<80 for k in ('width','height')):continue
        for attr in ('data-src','data-original','src'):
            url=safe_image_url(node.get(attr),base)
            if url:return url
    return ''


def feed_item_image(item, content_html, base):
    """RSS media/enclosure, Atom image enclosure, then embedded article markup."""
    for node in item.iter():
        local = node.tag.rsplit('}', 1)[-1].lower()
        is_media = node.tag.startswith('{http://search.yahoo.com/mrss/}') and local in ('content', 'thumbnail')
        kind = (node.get('type') or '').lower()
        if is_media and (node.get('medium') == 'video' or kind.startswith(('video/', 'audio/'))):
            continue
        if is_media or local == 'enclosure' and kind.startswith('image/'):
            candidate = safe_image_url(node.get('url'), base)
            if candidate: return candidate
        if local == 'link' and node.get('rel') == 'enclosure' and kind.startswith('image/'):
            candidate = safe_image_url(node.get('href'), base)
            if candidate: return candidate
    return article_image(content_html, base, 'body')
