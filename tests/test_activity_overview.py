from fastapi.testclient import TestClient
from backend.main import app
from backend.activity_overview import activity_overview
from drl import config, database


def test_extracts_actual_agenda_audience_and_warnings():
    text = '''Tham quan doanh nghiệp
Nội dung chương trình:
- Giới thiệu sản phẩm
- Giao lưu cùng kỹ sư
- Tham quan văn phòng
Thông tin chương trình:
- Số lượng: 45 sinh viên (từ năm 2 trở lên)
- Phương tiện: tự túc
Thời hạn đăng ký: hết ngày 18/11/2026
Lưu ý:
- Sinh viên vắng mặt không phép sẽ bị đưa vào Blacklist.
'''
    result = activity_overview({'title': 'Tham quan doanh nghiệp', 'description': text})
    assert result['highlights'] == ['Giới thiệu sản phẩm', 'Giao lưu cùng kỹ sư', 'Tham quan văn phòng']
    assert result['audience'] == ['Số lượng: 45 sinh viên (từ năm 2 trở lên)']
    assert result['notes'][0] == 'Sinh viên vắng mặt không phép sẽ bị đưa vào Blacklist.'
    assert 'Thời hạn đăng ký: hết ngày 18/11/2026' in result['notes']
    assert result['source_text'] == text.strip()
    assert result['method'] == 'EXTRACTIVE_SAVED_TEXT'


def test_missing_content_does_not_invent_benefits_or_requirements():
    result = activity_overview({'title': 'Hội thảo', 'expected_score': 5, 'ai_explanation': 'Unsupported claim'})
    assert result['has_content'] is False
    assert result['intro'] == ''
    assert result['highlights'] == result['audience'] == result['notes'] == []
    result = activity_overview({'raw_text': '<p>Đối tượng: sinh viên năm 3</p><p>Địa điểm: Phòng B12</p>'})
    assert result['audience'] == ['Đối tượng: sinh viên năm 3']
    assert result['highlights'] == []


def test_readonly_detail_api_and_not_found(tmp_path, monkeypatch):
    db = tmp_path / 'detail.db'
    monkeypatch.setattr(config, 'DB_PATH', db)
    database.init_db(db)
    aid = database.insert_activity({'title': 'Workshop', 'description': 'Nội dung:\n- Thực hành kỹ năng làm việc nhóm'}, db)
    before = database.get_activity(aid, db)
    client = TestClient(app)
    response = client.get(f'/api/v1/activities/{aid}')
    assert response.status_code == 200
    assert response.json()['overview']['highlights'] == ['Thực hành kỹ năng làm việc nhóm']
    assert database.get_activity(aid, db) == before
    assert client.get('/api/v1/activities/9999999').status_code == 404
    assert client.get('/api/v1/activities').status_code == 200


def test_short_imported_title_not_repeated_as_summary():
    short = '[TIN TỐT] TUYÊN DƯƠNG 02 SINH VIÊN KHOA TOÁN - T...'
    full = 'TUYÊN DƯƠNG 02 SINH VIÊN KHOA TOÁN - TIN HỌC ĐẠT DANH HIỆU SINH VIÊN 5 TỐT'
    text = f'{short}\n{short}\n[TIN TỐT]\n{full}\nThông báo ghi nhận thành tích sinh viên trong năm học.'
    result = activity_overview({'title':short,'description':text})
    assert result['intro'] == full
    assert result['source_text'] == text
    assert short not in result['intro']


def test_seminar_abstract_is_not_just_english_title_or_address():
    title = 'Thông báo Seminar Xác suất – Thống kê: Logistic Regression Model For Differentially-Private Matrix Masking Data'
    text = '''LOGISTIC REGRESSION MODEL FOR DIFFERENTIALLY-PRIVATE MATRIX MASKING DATA
Trường Đại học Khoa học tự nhiên, ĐHQG-HCM
227 Nguyễn Văn Cừ, phường Chợ Quán, TP. Hồ Chí Minh
Tóm tắt báo cáo
In the age of data-driven innovation, privacy-protected data collection methods have become essential
for balancing the interests of organizations and individuals.
As such, statistical analysis is particularly challenging for nonlinear models.
ĐĂNG KÝ THAM DỰ
Đăng ký Seminar Thống kê
Tham dự tự do nhưng cần đăng ký trước để Ban Tổ chức chuẩn bị phòng seminar phù hợp.
THỜI HẠN ĐĂNG KÝ
01/12 – 05/12/2026
Đến hết Thứ Bảy, ngày 05/12/2026
'''
    result = activity_overview({'title':title,'description':text})
    assert result['intro'] == ''
    assert result['highlights'][0] == ('In the age of data-driven innovation, privacy-protected data collection methods have become essential '
                                        'for balancing the interests of organizations and individuals.')
    assert result['registration'] == ['Tham dự tự do nhưng cần đăng ký trước để Ban Tổ chức chuẩn bị phòng seminar phù hợp.']
    assert result['notes'] == ['Thời hạn đăng ký: 01/12 – 05/12/2026']
    assert result['source_text'] == text.strip()


def test_english_abstract_heading_and_no_invented_translation():
    result = activity_overview({'title':'Seminar: Privacy protected data',
        'description':'Privacy protected data\nAbstract:\nThis method estimates nonlinear models.\nRegistration:\n'})
    assert result['highlights'][0] == 'This method estimates nonlinear models.'
    assert result['audience'] == []


def test_full_post_not_masked_by_nonempty_short_description():
    raw = 'Nội dung:\n- Thực hành dựng mô hình dữ liệu từ ví dụ cụ thể.\nĐối tượng:\nSinh viên năm 2 trở lên.\nLưu ý:\nBắt buộc điểm danh và nộp minh chứng cuối buổi.'
    result = activity_overview({'title':'Workshop dữ liệu','description':'Workshop dữ liệu','raw_text':raw})
    assert result['source_field'] == 'raw_text'
    assert result['source_text'] == raw
    assert result['highlights'] == ['Thực hành dựng mô hình dữ liệu từ ví dụ cụ thể.']
    assert result['audience'] == ['Sinh viên năm 2 trở lên.']
    assert result['preparation'] == ['Bắt buộc điểm danh và nộp minh chứng cuối buổi.']


def test_inline_headings_html_lists_and_script_are_handled():
    result = activity_overview({'description':'<script>bad()</script><h3>1. Nội dung:</h3><ul><li>Thực hành xử lý tín hiệu với ví dụ thực tế.</li><li>Thảo luận các bài toán ứng dụng trong y học.</li></ul><p>Đối tượng: sinh viên năm 3</p><p>Hạn đăng ký: 12/12/2026</p>'})
    assert len(result['highlights']) == 2
    assert result['audience'] == ['Đối tượng: sinh viên năm 3']
    assert result['preparation'] == ['Hạn đăng ký: 12/12/2026']
    assert 'bad()' not in result['source_text']


def test_unfamiliar_prose_has_extract_without_topic_whitelist_or_repetition():
    first = 'Các phương pháp khảo sát địa chất hiện đại giúp mô tả cấu trúc dưới lòng đất.'
    second = 'Người học phân tích các mẫu địa tầng và đối chiếu kết quả đo tại hiện trường.'
    result = activity_overview({'description': first + ' ' + second})
    assert result['intro'] == first
    assert result['highlights'] == [second]
    assert result['notes'] == result['preparation'] == []


def test_abstract_stops_at_metadata_and_keeps_warnings_separate():
    result = activity_overview({'description':'Abstract:\nWe compare two estimators on real datasets.\nThời gian: 09:00 ngày 12/12/2026\nBắt buộc đăng ký trước và mang thẻ sinh viên.\nĐịa điểm: Phòng B12'})
    assert result['highlights'] == ['We compare two estimators on real datasets.']
    assert result['preparation'] == ['Bắt buộc đăng ký trước và mang thẻ sinh viên.']
    assert not any('Phòng B12' in text for text in result['highlights'])


def test_nan_description_does_not_override_raw_and_no_fabricated_data():
    result = activity_overview({'description':float('nan'),'raw_text':'Đối tượng: sinh viên năm 2'})
    assert result['audience'] == ['Đối tượng: sinh viên năm 2']
    assert result['source_field'] == 'raw_text'
    assert result['preparation'] == []
    assert activity_overview({'title':'Empty','description':float('nan')})['has_content'] is False
