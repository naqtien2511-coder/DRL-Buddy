"""Conservative registration-link extraction from already stored post text. No fetching."""
import re
from urllib.parse import parse_qs, urlsplit

_URL = re.compile(r'https?://[^\s<>\"\u200b]+', re.I)
_REGISTER = re.compile(r'đăng\s*k[ýí]|registration|register|sign\s*up', re.I)
_OTHER = re.compile(r'điểm\s*danh|xác\s*nhận\s*(?:tham\s*gia|đã)|khảo\s*sát|thu\s*hoạch|check[ -]?in|attendance|survey|feedback|tài\s*liệu', re.I)


def safe_web_url(value):
    try:
        u = urlsplit(value)
        if u.scheme not in ('http', 'https') or not u.hostname or u.username or u.password:
            return None
        if u.hostname.lower() in ('l.facebook.com', 'lm.facebook.com') and u.path == '/l.php':
            return safe_web_url(parse_qs(u.query).get('u', [''])[0])
        if u.hostname.lower() == 'facebook.com' or u.hostname.lower().endswith('.facebook.com'):
            return None
        return value
    except (ValueError, TypeError):
        return None


def registration_links(text):
    result = []
    previous = ''
    for line in str(text or '').splitlines():
        for match in _URL.finditer(line):
            url = safe_web_url(match.group().rstrip('.,;:!?)]}…'))
            if not url or url in result:
                continue
            # Prefer the nearest label before this URL, not a later URL's label.
            prefix = line[:match.start()]
            prefix = _URL.split(prefix)[-1][-220:]
            context = prefix if prefix.strip(' :-•|→') else previous[-220:]
            if not _REGISTER.search(context) and not _OTHER.search(context):
                context = previous[-220:] + ' ' + context
            positive, negative = list(_REGISTER.finditer(context)), list(_OTHER.finditer(context))
            if positive and (not negative or positive[-1].start() > negative[-1].start()):
                result.append(url)
        if line.strip():
            previous = line
    return result
