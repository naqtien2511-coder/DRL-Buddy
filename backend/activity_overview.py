"""Literal previews from saved text only; no remote AI or inferred eligibility."""
import html
import re
import unicodedata


def normalized(value):
    value = unicodedata.normalize('NFKC', str(value or ''))
    return ''.join(c for c in unicodedata.normalize('NFD', value.lower().replace('đ', 'd')) if unicodedata.category(c) != 'Mn')


def excerpt(value, size=260):
    value = re.sub(r'\s+', ' ', value).strip()
    return value if len(value) <= size else value[:size].rsplit(' ', 1)[0] + '…'


def saved_text(value):
    if not isinstance(value, str) or not value.strip():
        return ''
    value = re.sub(r'<(script|style)\b[^>]*>.*?</\1\s*>', '', value, flags=re.I | re.S)
    value = re.sub(r'<(?:br\b[^>]*|/(?:p|div|li|h[1-6]|tr|section))\s*>', '\n', value, flags=re.I)
    value = re.sub(r'<[^>]+>', '', value)
    return html.unescape(value).replace('\r', '').replace('\u200b', '').strip()


SECTIONS = {
    'abstract': ('tom tat bao cao', 'tom tat', 'abstract', 'summary', 'mo ta', 'gioi thieu'),
    'highlights': ('noi dung chuong trinh', 'noi dung hoat dong', 'noi dung', 'chuong trinh', 'agenda', 'program', 'highlights'),
    'audience': ('doi tuong', 'doi tuong tham gia', 'danh cho', 'participants', 'audience'),
    'notes': ('luu y', 'yeu cau', 'quy dinh', 'dieu kien tham gia', 'important', 'requirements', 'notes'),
    'registration': ('dang ky', 'dang ky tham du', 'dang ky tham gia', 'cach thuc dang ky', 'huong dan dang ky', 'registration', 'register'),
    'deadline': ('thoi han dang ky', 'han dang ky', 'registration deadline', 'deadline'),
    'metadata': ('thong tin chuong trinh', 'thong tin hoat dong', 'thong tin chi tiet', 'thoi gian', 'dia diem', 'bao cao vien', 'dien gia', 'lien he', 'speaker', 'venue', 'time', 'contact'),
}
HEADINGS = {name: category for category, names in SECTIONS.items() for name in names}
METADATA = r'(?:thoi gian|dia diem|han dang ky|thoi han dang ky|lien he|bao cao vien|dien gia|speaker|venue|time|contact)\s*[:：]'
ACTION = r'bat buoc|vang mat|blacklist|khong hoan|rot mon|diem danh|minh chung|can mang|yeu cau|dieu kien|han dang ky|thoi han dang ky|chi phi|le phi|muc phi|trang phuc|phuong tien|tu tuc|dang ky truoc|can dang ky'


def activity_overview(activity):
    description, raw = saved_text(activity.get('description')), saved_text(activity.get('raw_text'))
    # A nonempty title/one-line description used to mask the full imported post.
    # Prefer the fuller source; preserve its text verbatim after HTML cleanup.
    text = raw if len(raw) > len(description) or not description else description
    source_field = 'raw_text' if text and text == raw else 'description' if text else None
    title = normalized(activity.get('title') or '').strip()
    title_key = re.sub(r'[^\w]', '', title)
    lines = []
    for original in text.split('\n'):
        line_key = re.sub(r'[^\w]', '', normalized(original))
        if title_key and (line_key == title_key or (len(line_key) > 30 and line_key in title_key)):
            continue
        if re.fullmatch(r'(?:\s*\[[^\]]+\]\s*[-–]?\s*)+', original):
            continue
        line = re.sub(r'^[\W_]+', '', original.strip(), flags=re.UNICODE).strip()
        line = re.sub(r'^(?:\d{1,2}|[IVX]{1,4})[.)]\s+', '', line)
        if line and not re.match(r'https?://|^#[\w]+(?:\s+#\w+)*$', line):
            lines.append(line)
    buckets = {'highlights': [], 'audience': [], 'notes': [], 'registration': []}
    section, intro, pending_deadline = None, '', False
    for line in lines:
        key = normalized(line)
        heading = re.sub(r'[\W_]+$', '', key, flags=re.UNICODE)
        prefix, separator, body = re.match(r'^([^:：]+)([:：]?)(.*)$', line).groups()
        prefix_key = re.sub(r'[\W_]+$', '', normalized(prefix), flags=re.UNICODE)
        category = HEADINGS.get(heading)
        inline_category = HEADINGS.get(prefix_key) if separator and body.strip() else None
        if category:
            if category == 'deadline':
                section, pending_deadline = None, ('Thời hạn đăng ký' if 'dang ky' in heading or heading == 'registration deadline' else line.rstrip(':： '))
            else:
                section = None if category == 'metadata' else category
                pending_deadline = False
            continue
        if inline_category:
            pending_deadline = False
            if inline_category == 'metadata':
                section = None; continue
            if inline_category == 'deadline':
                buckets['notes'].append(line); section = None; continue
            section = inline_category
            if section == 'audience':
                buckets['audience'].append(line); continue
            line = body.strip(); key = normalized(line)
        if pending_deadline:
            deadline_label, pending_deadline = pending_deadline, False
            if re.search(r'\d', line):
                buckets['notes'].append(deadline_label + ': ' + line); continue
        # Explicit fields and important participation constraints override the
        # previous section. An abstract must not swallow deadlines or warnings.
        category = None
        if re.match(r'(doi tuong|danh cho|so luong|quy mo|doi tuyen)\s*[:：]', key):
            category = 'audience'
        elif re.search(ACTION, key):
            category = 'notes' if not ('dang ky' in key and section == 'registration') else 'registration'
        elif re.match(METADATA, key):
            section = None; continue
        elif section == 'abstract':
            if buckets['highlights'] and not re.search(r'[.!?:]$', buckets['highlights'][-1]):
                buckets['highlights'][-1] += ' ' + line
            else:
                buckets['highlights'].append(line)
            continue
        elif section:
            category = section
        if category:
            if line not in buckets[category]:
                buckets[category].append(line)
        elif not intro and not buckets['highlights'] and len(line) > 35 and not re.match(r'truong dai hoc|\d+\s+(nguyen|duong)|bao cao vien|dien gia|speaker|\d{1,2}[/.-]\d', key):
            intro = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-Ỹ])', line)[0]
    if not buckets['highlights']:
        assigned = {normalized(x) for values in buckets.values() for x in values}
        for line in lines:
            # No vocabulary whitelist: prose about a new topic should still
            # produce a useful extract instead of an empty panel.
            for sentence in re.split(r'(?<=[.!?;])\s+', line):
                key = normalized(sentence)
                if len(sentence) < 36 or len(sentence.split()) < 6 or key == normalized(intro) or key in assigned:
                    continue
                if re.match(METADATA, key) or re.search(ACTION, key) or re.match(r'truong dai hoc|\d+\s+(nguyen|duong)|https?://', key):
                    continue
                if re.sub(r'[^\w]', '', key) in title_key:
                    continue
                buckets['highlights'].append(sentence); assigned.add(key)
                if len(buckets['highlights']) >= 3:
                    break
            if len(buckets['highlights']) >= 3:
                break
    def importance(line):
        key = normalized(line)
        if any(word in key for word in ('blacklist', 'vang mat', 'rot mon', 'khong hoan', 'bat buoc', 'minh chung', 'diem danh')):
            return 0
        return 1 if 'han dang ky' in key else 2
    buckets['notes'].sort(key=importance)
    # Source-backed preparation, no invented requirements or generated benefits.
    preparation = []
    for item in buckets['notes'] + buckets['registration']:
        if re.search(ACTION, normalized(item)) and item not in preparation:
            preparation.append(item)
    terms = re.findall(r'[“"«]([^”"»]{4,90})[”"»]', str(activity.get('title') or ''))
    return {
        'intro': excerpt(intro) if intro else '',
        'highlights': [excerpt(x, 320) for x in buckets['highlights'][:4]],
        'audience': [excerpt(x, 240) for x in buckets['audience'][:2]],
        'notes': [excerpt(x, 360) for x in buckets['notes'][:3]],
        'registration': [excerpt(x, 240) for x in buckets['registration'] if len(x) > 35][:2],
        'preparation': [excerpt(x, 360) for x in preparation[:4]],
        'key_terms': terms[:6],
        'source_text': text,
        'source_field': source_field,
        'has_content': bool(text),
        'method': 'EXTRACTIVE_SAVED_TEXT',
    }
