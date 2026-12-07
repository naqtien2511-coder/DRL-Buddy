"""Narrow presentation corrections; never rewrite source titles or raw evidence."""
import re


def title_presentation(value):
    original=str(value or '')
    # The Library listing itself currently omits B in this exact heading.
    corrected=re.sub(r'^(\s*)ÁO(?= CÁO\s+CHUYÊN ĐỀ\b)',r'\1BÁO',original,flags=re.I)
    if corrected==original:return {'title':value}
    return {'title':corrected,'source_title':original,
            'title_adjustment':'Tiêu đề hiển thị đã bổ sung chữ B bị thiếu; nội dung bài gốc được giữ nguyên.'}
