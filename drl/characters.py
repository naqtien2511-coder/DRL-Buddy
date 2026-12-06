"""Finite, versioned avatar recipes. No uploads, URLs, SVG or executable markup."""
from __future__ import annotations

CATALOG = {
    'kind': ['human', 'whale'],
    'skin': ['sand', 'peach', 'honey', 'bronze', 'umber', 'espresso', 'rose', 'ivory'],
    'hair': ['sweep', 'bob', 'curls', 'crop', 'bun', 'none'],
    'hair_color': ['ink', 'brown', 'chestnut', 'gold', 'silver', 'plum'],
    'eyes': ['bright', 'happy', 'calm'],
    'mouth': ['smile', 'grin', 'soft'],
    'outfit': ['hoodie', 'jacket', 'tee'],
    'shirt': ['teal', 'blue', 'violet', 'coral', 'gold', 'slate'],
    'accessory': ['none', 'round', 'square', 'headphones', 'cap'],
    'background': ['mint', 'sky', 'lilac', 'peach', 'night'],
    'whale_color': ['ocean', 'mint', 'violet', 'rose', 'gold'],
    'whale_pattern': ['plain', 'stars', 'freckles'],
    'whale_accessory': ['none', 'round', 'scarf', 'headphones', 'sailor'],
}
DEFAULT_CHARACTER = {'version': 1, **{key: values[0] for key, values in CATALOG.items()}}


def validate_character(value: dict) -> dict:
    if not isinstance(value, dict) or set(value) - set(DEFAULT_CHARACTER):
        raise ValueError('Cấu hình nhân vật không hợp lệ.')
    if type(value.get('version')) is not int or value['version'] != 1:
        raise ValueError('Phiên bản nhân vật không được hỗ trợ.')
    result = dict(DEFAULT_CHARACTER)
    for key, choices in CATALOG.items():
        choice = value.get(key, result[key])
        if not isinstance(choice, str) or choice not in choices:
            raise ValueError(f'Tùy chọn nhân vật không hợp lệ: {key}.')
        result[key] = choice
    return result
