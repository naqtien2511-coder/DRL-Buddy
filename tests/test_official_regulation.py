"""Official PDF reference + conservative, owner/semester scoped officer forecast.
All database fixtures synthetic and isolated; no real accounts or live writes.
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from drl import config, database, progress_predict as pp, ui_common, nlp_engine
from drl.academic_scope import academic_owner
from drl.regulation import GROUPS, RULES, officer_bonus, reference
from backend.schemas import StudentProfileIn
from backend.v1 import profile as routes, criteria


@pytest.fixture
def db(tmp_path, monkeypatch):
    path=tmp_path/'regulation.sqlite'
    monkeypatch.setattr(config,'DB_PATH',path)
    database.init_db(path)
    return path


def declaration(**kw):
    return dict(student_id='FIXTURE',semester='EVALUATION',current_total_score=50,
                officer_role='class_committee',officer_assessment='completed_well',
                officer_score_status='not_included',**kw)


@pytest.mark.parametrize('role,assessment,status,points',[
    ('class_committee','completed_well','not_included',10),
    ('class_committee','completed_excellent','not_included',10),
    ('class_committee','completed_well','included',0),
    ('class_committee','completed_well','unknown',0),
    ('class_committee','not_assessed','not_included',0),
    ('class_committee','not_completed','not_included',0),
    ('union_association','completed_excellent','not_included',0),
    ('other','completed_well','not_included',0),
    ('none','completed_well','not_included',0),
])
def test_bonus_conditions(role,assessment,status,points):
    value=officer_bonus(dict(officer_role=role,officer_assessment=assessment,officer_score_status=status))
    assert value['applied_points']==points
    assert value['criterion_code']=='TC_4' and value['rule_code']=='4.7'
    assert value['official'] is False and value['source']=='SELF_DECLARED'


def test_bonus_without_activity_and_no_official_mutation(db):
    database.upsert_profile(declaration(),db)
    pred=pp.predict_progress(db)
    assert pred['totals']['min']==pred['totals']['max']==10
    assert pred['totals']['n_activities']==0 and not pred['completed']
    assert next(r for r in pred['rows'] if r['criterion_code']=='TC_4')['pred_min']==10
    assert next(r for r in pred['rows'] if r['criterion_code']=='TC_5')['pred_max']==0
    assert '10' in pp.summarize(pred)
    assert database.latest_profile(db)['current_total_score']==50
    assert pp.predict_progress(db,semester='OTHER')['totals']['max']==0


def test_owner_and_semester_isolation(db):
    with academic_owner('user:fixture-a'):
        database.upsert_profile(declaration(),db)
        assert pp.predict_progress(db)['totals']['max']==10
    with academic_owner('user:fixture-b'):
        assert pp.predict_progress(db)['totals']['max']==0
        database.upsert_profile(dict(student_id='FIXTURE',semester='EVALUATION'),db)
        assert pp.predict_progress(db)['totals']['max']==0
    with academic_owner('user:fixture-a'):
        database.upsert_profile(dict(student_id='FIXTURE',semester='OTHER'),db)
        assert database.get_profile('FIXTURE','OTHER',db)['officer_role']=='none'
        assert database.get_profile('FIXTURE','EVALUATION',db)['officer_score_status']=='not_included'


def test_new_sync_reconfirms_no_double_count_and_retains_role(db):
    database.upsert_profile(declaration(),db)
    ui_common.apply_sync_payload(dict(sync_source='HCMUS_CHROME_EXTENSION_V1',student_profile={
        'student_id':'FIXTURE','semester':'EVALUATION','current_total_score':60,'score_type':config.SCORE_TYPE_OFFICIAL
    },drl_progress=[dict(criterion_code='TC_4',current_score=20,max_score=25)],timetable=[]),db_path=db)
    p=database.latest_profile(db)
    assert p['officer_role']=='class_committee' and p['officer_assessment']=='completed_well'
    assert p['officer_score_status']=='unknown'
    assert p['current_total_score']==60
    assert pp.predict_progress(db)['totals']['max']==0
    assert database.get_criterion_progress('FIXTURE','EVALUATION',db).iloc[0]['current_score']==20


def test_both_group_and_overall_caps(db):
    database.upsert_profile(declaration(),db)
    for g in GROUPS:
        for i in range(11):
            aid=database.insert_activity(dict(title=f"Fixture {g['code']} {i}",criterion_code=g['code'],
                relevance_label='POTENTIAL_DRL',expected_score_min=5,expected_score_max=5,
                score_estimate_source='ADMIN_SET'),db)
            database.mark_activity_done(aid,db_path=db)
    pred=pp.predict_progress(db)
    assert [r['pred_max'] for r in pred['rows']]==[30,20,25,25,30]
    assert pred['totals']['uncapped_max']==130
    assert pred['totals']['min']==pred['totals']['max']==pred['totals']['max_score']==100
    assert pred['totals']['group_caps_total']==130
    assert database.latest_profile(db)['current_total_score']==50


def test_reference_and_api_validation(db):
    app=FastAPI();app.include_router(routes.router,prefix='/api/v1');app.include_router(criteria.router,prefix='/api/v1')
    client=TestClient(app)
    r=client.get('/api/v1/criteria').json()['regulation']
    assert r['total_cap']==100 and [g['max_score'] for g in r['groups']]==[30,20,25,25,30]
    rules={rule['code']:rule for rule in RULES}
    assert '+15' in rules['1.1']['points'] and rules['1.1']['amended_2023']
    assert rules['2.3']['amended_2023'] and rules['6.7']['amended_2023']
    assert any(x['code']=='4.7' for x in r['groups'][3]['rules'])
    body=declaration()
    assert client.put('/api/v1/profile',json={**body,'officer_role':'invented'}).status_code==422
    result=client.put('/api/v1/profile',json=body)
    assert result.status_code==200,result.text
    assert result.json()['profile']['officer_score_status']=='not_included'
    database.init_db(db);database.init_db(db)
    assert database.latest_profile(db)['officer_role']=='class_committee'
    assert database.latest_profile(db)['current_total_score']==50


def test_new_profile_has_no_cross_semester_details_or_declaration(db):
    database.upsert_profile({**declaration(),'has_detailed_criteria':True},db)
    app=FastAPI();app.include_router(routes.router,prefix='/api/v1');client=TestClient(app)
    result=client.put('/api/v1/profile',json=dict(student_id='NEW',semester='NEW',full_name='New Fixture'))
    assert result.status_code==200
    assert result.json()['profile']['student_id']=='NEW'
    p=database.get_profile('NEW','NEW',db)
    assert not p['has_detailed_criteria'] and p['officer_role']=='none'
    assert database.get_profile('FIXTURE','EVALUATION',db)['officer_role']=='class_committee'


def test_custom_catalog_is_preserved(db):
    database.upsert_criterion(dict(code='CUSTOM',name='Fixture custom',max_score=12),db)
    assert database.ensure_rule_framework(db)==0
    assert database.get_criteria(db)['code'].tolist()==['CUSTOM']
    assert [r['max_score'] for r in pp.predict_progress(db)['rows']]==[30,20,25,25,30]


@pytest.mark.parametrize('text,expected',[
    ('HỘI THẢO KHOA HỌC VỀ AI','TC_1'),('WORKSHOP KỸ NĂNG THUYẾT TRÌNH','TC_1'),
    ('ĐÁNH GIÁ MÔN HỌC KHẢO SÁT','TC_2'),('GIẢI BÓNG ĐÁ SINH VIÊN','TC_3'),
    ('CHIẾN DỊCH TÌNH NGUYỆN MÙA HÈ XANH','TC_4'),('NGÀY HỘI HIẾN MÁU NHÂN ĐẠO','TC_4'),
    ('TUYÊN DƯƠNG SINH VIÊN 5 TỐT','TC_5'),
])
def test_updated_nlp_semantics(text,expected):
    for catalog in (None,GROUPS):
        result=nlp_engine.ExtractionResult(title=text)
        nlp_engine.extract_criterion(text,catalog,result)
        assert result.criterion_code==expected


def test_old_framework_migrates_predictions_once_not_official_rows(db):
    legacy_names=[
        'Trách nhiệm chấp hành pháp luật và nội quy, quy chế của nhà trường',
        'Trách nhiệm, tinh thần và thái độ trong học tập',
        'Trách nhiệm tham gia các hoạt động chính trị, xã hội, văn hóa, văn nghệ, thể thao, phòng chống tội phạm, tệ nạn xã hội',
        'Trách nhiệm công dân trong quan hệ cộng đồng',
        'Trách nhiệm và kết quả tham gia công tác cán bộ lớp, công tác đoàn thể, các tổ chức khác của nhà trường hoặc có thành tích xuất sắc trong học tập, rèn luyện được cơ quan có thẩm quyền khen thưởng',
    ]
    for i,(name,cap) in enumerate(zip(legacy_names,[20,20,30,15,15]),1):
        database.upsert_criterion(dict(code=f'TC_{i}',name=name,max_score=cap),db)
    database.upsert_profile(declaration(),db)
    database.replace_criterion_progress('FIXTURE','EVALUATION',[dict(criterion_code='TC_1',current_score=18,max_score=20)],db)
    before=database.get_criterion_progress('FIXTURE','EVALUATION',db)[['criterion_code','current_score','max_score']].to_dict('records')
    ids=[]
    for title,code in [('Hội thảo khoa học AI','TC_3'),('Tình nguyện mùa hè xanh','TC_3'),('Cán sự lớp hoàn thành tốt','TC_5')]:
        ids.append(database.insert_activity(dict(title=title,criterion_code=code,relevance_label='POTENTIAL_DRL'),db))
    assert database.ensure_rule_framework(db)==5
    assert database.ensure_rule_framework(db)==0
    acts=database.get_activities(db_path=db).set_index('id')
    assert [acts.loc[i]['criterion_code'] for i in ids]==['TC_1','TC_4','TC_4']
    after=database.get_criterion_progress('FIXTURE','EVALUATION',db)[['criterion_code','current_score','max_score']].to_dict('records')
    assert before==after
    assert database.latest_profile(db)['current_total_score']==50


def test_existing_profile_schema_additive_and_idempotent(db):
    database.upsert_profile(dict(student_id='OLD_FIXTURE',semester='OLD',current_total_score=0),db)
    with database.transaction(db) as conn:
        for col in ('officer_role','officer_assessment','officer_score_status'):
            conn.execute(f'ALTER TABLE StudentProfile DROP COLUMN {col}')
    database.init_db(db);database.init_db(db)
    p=database.latest_profile(db)
    assert p['student_id']=='OLD_FIXTURE' and p['current_total_score']==0
    assert p['officer_score_status']=='unknown' and p['officer_role']=='none'


def test_sync_total_without_official_label_reconfirms_and_schedule_only_retains(db):
    database.upsert_profile(declaration(),db)
    ui_common.apply_sync_payload(dict(sync_source='HCMUS_CHROME_EXTENSION_V1',student_profile={
        'student_id':'FIXTURE','semester':'EVALUATION'
    },drl_progress=[],timetable=[dict(course_code='FIX',course_name='Fixture',day_of_week='Monday',start_time='08:00',end_time='09:00')]),db_path=db)
    assert database.latest_profile(db)['officer_score_status']=='not_included'
    ui_common.apply_sync_payload(dict(sync_source='HCMUS_CHROME_EXTENSION_V1',student_profile={
        'student_id':'FIXTURE','semester':'EVALUATION','current_total_score':60
    },drl_progress=[],timetable=[]),db_path=db)
    assert database.latest_profile(db)['officer_score_status']=='unknown'
    assert pp.predict_progress(db)['totals']['max']==0
