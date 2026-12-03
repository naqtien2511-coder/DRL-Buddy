from backend.registration_links import registration_links


def test_direct_registration_not_attendance():
    text = 'Đăng ký tham gia tại: https://forms.gle/signup\nLink xác nhận tham gia: https://forms.gle/checkin'
    assert registration_links(text) == ['https://forms.gle/signup']


def test_no_guessing_bare_forms():
    assert registration_links('Tài liệu: https://forms.gle/docs\nhttps://forms.gle/unknown') == []
    assert registration_links('Khảo sát: https://forms.gle/survey') == []
    assert registration_links('Đăng ký tham gia: javascript:alert(1)') == []


def test_linebreak_and_tracking_redirect():
    assert registration_links('Link đăng ký:\nhttps://l.facebook.com/l.php?u=https%3A%2F%2Fforms.gle%2Fabcd&h=x') == ['https://forms.gle/abcd']


def test_multiple_and_duplicates():
    assert registration_links('Đăng ký: https://forms.gle/a\nĐăng ký: https://forms.gle/a\nĐăng ký: https://example.com/b.') == ['https://forms.gle/a', 'https://example.com/b']


def test_no_credential_or_fake_protocol():
    assert registration_links('Đăng ký: https://user:password@example.com/x') == []
    assert registration_links('Đăng ký: https://facebook.com/page/posts/123') == []


def test_label_after_other_link_same_line():
    assert registration_links('Khảo sát: https://forms.gle/a | Đăng ký: https://forms.gle/b') == ['https://forms.gle/b']


def test_activities_endpoint_includes_existing_post_links(monkeypatch):
    import pandas as pd
    from backend.v1 import activities
    monkeypatch.setattr(activities.database, 'get_activities', lambda: pd.DataFrame([{
        'id': 1, 'title': 'Workshop', 'raw_text': 'Link đăng ký tham gia: https://forms.gle/existing',
        'post_url': 'https://facebook.com/page/posts/1', 'criterion_code': 'TC_2',
    }]))
    monkeypatch.setattr(activities.pp, 'completed_ids', lambda: set())
    result = activities.list_activities()
    assert result['items'][0]['registration_url'] == 'https://forms.gle/existing'
    assert result['items'][0]['url'] == 'https://facebook.com/page/posts/1'
