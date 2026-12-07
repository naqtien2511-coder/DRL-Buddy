from backend.activity_display import title_presentation
from backend.v1.activities import list_activities
from drl import database,config


def test_narrow_source_typo_is_corrected_for_display_only():
    original='ÁO CÁO CHUYÊN ĐỀ: KỸ NĂNG TÌM KIẾM THÔNG TIN TÀI LIỆU TRONG EDS – TRỰC TUYẾN'
    shown=title_presentation(original)
    assert shown['title']=='B'+original and shown['source_title']==original and shown['title_adjustment']
    for title in ['BÁO CÁO CHUYÊN ĐỀ','ÁO KHOÁC CHUYÊN DỤNG','ÁO CÁO KHÁC','Workshop']:
        assert title_presentation(title)=={'title':title}


def test_api_presentation_does_not_rewrite_stored_title_or_evidence(tmp_path,monkeypatch):
    monkeypatch.setattr(config,'DB_PATH',tmp_path/'title.db');database.init_db()
    original='ÁO CÁO CHUYÊN ĐỀ: KỸ NĂNG TÌM KIẾM TÀI LIỆU'
    aid=database.insert_activity(dict(title=original,description='Kỹ năng học thuật',expected_score=5))
    shown=list_activities()['items'][0]
    assert shown['title']=='B'+original and shown['source_title']==original
    assert database.get_activity(aid)['title']==original
