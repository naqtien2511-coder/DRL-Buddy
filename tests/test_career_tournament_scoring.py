import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from drl import config,database,progress_predict
from drl.activity_scoring import evaluate
from backend.v1 import activities
from backend.roadmap_explain import explain_activity

VISIT=dict(title='Đăng ký tham tham công ty DXC VIETNAM ngày16/12',organizer='Khoa Công nghệ Thông tin - HCMUS',criterion_code='TC_4',description='Tham quan văn phòng, tìm hiểu môi trường làm việc và phát triển sự nghiệp trong ngành IT. Nội dung: ServiceNow Career, Office tour. Sinh viên có tên trong danh sách chính thức và tham gia theo yêu cầu sẽ được cộng ĐRL.')
TOURNAMENT=dict(title='[HTTT] – [USCC] TEACHER APPRECIATION TOURNAMENT2026',organizer='Câu lạc bộ Cờ vua Trường Đại học Khoa học Tự nhiên',description='Giải đấu cho những người yêu cờ. Điều lệ: https://go.hcmuschess.edu.vn/tat2026-regulations')


def test_career_visit_maps_one_suggested_rule_not_old_part4():
    s=evaluate(VISIT)
    assert (s['rule_code'],s['criterion_number'],s['criterion_code'],s['min'],s['max'])==('1.9',3,'TC_1',5,5)
    assert s['conditional'] and not s['official'] and 'đề xuất' in s['match_note']
    assert any('không tự cộng thêm3.8' in c for c in s['conditions'])


@pytest.mark.parametrize('description',['Office tour, ServiceNow Career','Tham quan văn phòng và phát triển sự nghiệp','Company visit for career orientation'])
def test_career_in_body_not_just_title(description):
    s=evaluate(dict(title='Tham quan công ty ABC',description=description))
    assert s['rule_code']=='1.9' and s['max']==5


def test_company_name_only_is_not_enough():
    assert not evaluate(dict(title='Tham quan công ty ABC'))['known']
    assert not evaluate({**VISIT,'relevance_label':'NOT_RELEVANT'})['known']
    assert not evaluate({**VISIT,'description':'Tham quan công ty, phát triển sự nghiệp. Không được cộng điểm rèn luyện.'})['known']
    assert evaluate(dict(title='Ngày hội việc làm cấp Khoa',description=VISIT['description']))['rule_code']=='3.8'


def test_chess_tournament_pending_level_has_conditional5_to10_not_zero_guess():
    s=evaluate(TOURNAMENT)
    assert (s['rule_code'],s['min'],s['max'],s['criterion_number'],s['criterion_code'])==('3.1',5,10,5,'TC_3')
    assert s['level_pending'] and s['conditional'] and not s['official']
    assert s['point_options']==[dict(label='Cấp Khoa',points=5),dict(label='Cấp Trường trở lên',points=10)]


@pytest.mark.parametrize('level,expected',[('Cấp Khoa',5),('Cấp Trường',10),('Cấp Quốc gia',10)])
def test_level_in_body_is_used(level,expected):
    s=evaluate({**TOURNAMENT,'description':TOURNAMENT['description']+' Quy mô: '+level})
    assert s['min']==s['max']==expected and not s['level_pending']


def test_stylized_unicode_tournament_and_no_school_level_from_affiliation():
    s=evaluate({**TOURNAMENT,'title':'𝑻𝑬𝑨𝑪𝑯𝑬𝑹 𝑨𝑷𝑷𝑹𝑬𝑪𝑰𝑨𝑻𝑰𝑶𝑵 𝑻𝑶𝑼𝑹𝑵𝑨𝑴𝑬𝑵𝑻'})
    assert s['rule_code']=='3.1' and s['level_pending']
    assert not evaluate({**TOURNAMENT,'description':'Giải cờ vua cấp CLB.'})['known']
    assert not evaluate(dict(title='Chess Tournament',description='Không cộng điểm rèn luyện.'))['known']
    assert not evaluate(dict(title='Tournament toán học cấp Khoa',description='Nội dung lập trình'))['rule_code']=='3.1'


def test_uncertain_or_missing_rule_does_not_reuse_stale_ai_part4():
    assert evaluate(dict(title='Một hoạt động chưa rõ',criterion_code='TC_4'))['criterion_code']==''


def test_api_warehouse_and_progress_share_same_recomputed_rule(tmp_path,monkeypatch):
    db=tmp_path/'scoring.sqlite';monkeypatch.setattr(config,'DB_PATH',db);database.init_db(db)
    a=database.insert_activity({**VISIT,'expected_score':4,'score_estimate_source':'DEFAULT_RANGE'})
    b=database.insert_activity({**TOURNAMENT,'expected_score':4,'criterion_code':'TC_4'})
    unknown=database.insert_activity(dict(title='Chưa rõ hoạt động nào',criterion_code='TC_4'))
    database.mark_activity_done(a);database.mark_activity_done(b)
    app=FastAPI();app.include_router(activities.router,prefix='/api/v1')
    items={r['id']:r for r in TestClient(app).get('/api/v1/activities').json()['items']}
    assert items[a]['score_range']=='5đ' and items[a]['criterion_code']=='TC_1'
    assert items[b]['score_range']=='5–10đ' and items[b]['criterion_code']=='TC_3'
    assert items[unknown]['criterion_code']==''
    assert progress_predict.predict_progress()['totals']['max']==15
    assert progress_predict.predict_progress()['totals']['min']==0
    assert database.get_activity(a)['criterion_code']=='TC_4','No silent DB rewrite'


def test_duration_warning_is_not_a_silent_change_to_math():
    item=dict(id=1,gross_score=5,duration_minutes=5760,time_cost=5775,cost_points=58.35,net_value=-53.35)
    e=explain_activity(dict(id=1),dict(candidates_enriched=[item],params=dict(time_budget_minutes=1200),net_selection={}))
    assert e['duration_needs_review'] and e['duration_minutes']==5760
    assert e['cost_points']==58.35 and e['net_value']==-53.35
