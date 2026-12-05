"""Conservative, extractive activity previews from already saved source text.
No remote model, new score calculation, database write or inferred eligibility.
"""
import html
import re
import unicodedata


def normalized(value):
    return ''.join(c for c in unicodedata.normalize('NFD', value.lower().replace('đ', 'd')) if unicodedata.category(c) != 'Mn')


def excerpt(value, size=260):
    value = re.sub(r'\s+', ' ', value).strip()
    if len(value) <= size:
        return value
    return value[:size].rsplit(' ', 1)[0] + '…'


def activity_overview(activity):
    text = str(activity.get('description') or activity.get('raw_text') or '').strip()
    text = re.sub(r'<(?:br\s*/?|/p|/div|/li)>', '\n', text, flags=re.I)
    text = re.sub(r'<[^>]+>', '', text)
    text = html.unescape(text).replace('\r', '').strip()
    title = normalized(str(activity.get('title') or '')).strip()
    title_key = re.sub(r'[^\w]', '', title, flags=re.UNICODE)
    lines = []
    for line in text.split('\n'):
        # Imported posts can repeat a shortened title with different leading
        # bullets/brackets. Never treat that fragment as the activity intro.
        line_key = re.sub(r'[^\w]', '', normalized(line), flags=re.UNICODE)
        if title_key and (line_key == title_key or (len(line_key) > 30 and line_key in title_key)):
            continue
        if re.fullmatch(r'(?:\s*\[[^\]]+\]\s*[-–]?\s*)+', line):
            continue
        line = re.sub(r'^[\W_]+', '', line.strip(), flags=re.UNICODE).strip()
        if not line or normalized(line).strip() == title or re.match(r'https?://', line):
            continue
        lines.append(line)
    buckets = {'highlights': [], 'audience': [], 'notes': [], 'registration': []}
    section = None
    intro = ''
    pending_note = False
    for line in lines:
        key = normalized(line)
        heading = key.rstrip(': .')
        if heading in ('tom tat bao cao', 'tom tat', 'abstract', 'summary'):
            section = 'abstract'; continue
        if heading in ('thoi han dang ky', 'han dang ky', 'registration deadline'):
            section = None; pending_note = True; continue
        if pending_note:
            if re.search(r'\d', line):
                buckets['notes'].append('Thời hạn đăng ký: ' + line)
                pending_note = False
                continue
            pending_note = False
        if len(line) < 95 and heading in ('noi dung chuong trinh', 'noi dung hoat dong', 'noi dung', 'chuong trinh', 'agenda'):
            section = 'highlights'; continue
        if len(line) < 95 and heading in ('luu y', 'yeu cau', 'quy dinh', 'dieu kien tham gia'):
            section = 'notes'; continue
        if len(line) < 95 and heading in ('thong tin chuong trinh', 'thong tin hoat dong', 'thong tin chi tiet'):
            section = None; continue
        if heading in ('dang ky', 'dang ky tham du', 'dang ky tham gia', 'cach thuc dang ky', 'huong dan dang ky'):
            section = 'registration'; continue
        if section == 'abstract':
            # Source paragraphs often hard-wrap at PDF/HTML line boundaries.
            if buckets['highlights'] and not re.search(r'[.!?:]$', buckets['highlights'][-1]):
                buckets['highlights'][-1] += ' ' + line
            else:
                buckets['highlights'].append(line)
            continue
        category = None
        if re.match(r'(doi tuong|danh cho|so luong|quy mo|doi tuyen)\s*[:：]', key):
            category = 'audience'
        elif re.match(r'(phuong tien|chi phi|le phi|muc phi|trang phuc|can mang|han dang ky|thoi han dang ky)\s*[:：]', key):
            category = 'notes'
        elif section:
            category = section
        if category:
            if line not in buckets[category]:
                buckets[category].append(line)
        elif not intro and not buckets['highlights'] and len(line) > 35 and not re.match(r'(thoi gian|dia diem|han dang ky|lien he)\s*:|truong dai hoc|\d+\s+(nguyen|duong)|bao cao vien|dien gia|speaker', key):
            intro = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-Ỹ])', line)[0]
    # If no explicit agenda exists, quote a few substantive original lines,
    # without inventing speaker, benefits, audience or evidence requirements.
    if not buckets['highlights']:
        for line in lines:
            key = normalized(line)
            if any(word in key for word in ('tham quan', 'trai nghiem', 'thao luan', 'chia se', 'noi dung', 'bao cao', 'giao luu')) and len(line) > 35:
                if line != intro and line not in sum(buckets.values(), []):
                    buckets['highlights'].append(line)
            if len(buckets['highlights']) >= 3:
                break
    def importance(line):
        key = normalized(line)
        if any(word in key for word in ('blacklist', 'vang mat', 'rot mon', 'khong hoan', 'bat buoc')):
            return 0
        if 'han dang ky' in key:
            return 1
        return 2
    buckets['notes'].sort(key=importance)
    return {
        'intro': excerpt(intro) if intro else '',
        'highlights': [excerpt(x, 320) for x in buckets['highlights'][:4]],
        'audience': [excerpt(x, 240) for x in buckets['audience'][:2]],
        'notes': [excerpt(x, 360) for x in buckets['notes'][:3]],
        'registration': [excerpt(x, 240) for x in buckets['registration'] if len(x) > 35][:2],
        'source_text': text,
        'has_content': bool(text),
        'method': 'EXTRACTIVE_SAVED_TEXT',
    }
