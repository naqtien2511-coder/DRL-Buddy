"""Conservative PDF estimates and saved-score goal scenario; synthetic data only."""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from drl import config,database,score_estimate as se,progress_predict as pp,pathway
from drl.activity_scoring import evaluate
from drl.regulation import profile_goal_forecast
from backend.v1 import activities,profile as profile_routes,dashboard
import pandas as pd


@pytest.fixture
def db(tmp_path,monkeypatch):
    path=tmp_path/'pdf.sqlite';monkeypatch.setattr(config,'DB_PATH',path);database.init_db(path)
    return path


@pytest.mark.parametrize('title,code,lo,hi',[
    ('Ngày hội hiến máu nhân đạo','4.2',10,10),
    ('Workshop kỹ năng thuyết trình','1.9',5,5),
    ('Hội thảo khoa học về AI','1.9',5,5),
    ('Talkshow kỹ năng giao tiếp','1.9',5,5),
    ('Quyên góp ủng hộ đồng bào','4.5',3,3),
    ('Khảo sát nhu cầu sinh viên','2.3',5,5),
    ('Đánh giá môn học học kỳ1','2.2',5,5),
    ('Ngày hội việc làm Khoa CNTT','3.8',5,5),
    ('Đối thoại sinh viên với Hiệu trưởng','3.10',5,5),
    ('Cuộc thi học thuật lập trình','1.6',5,5),
    ('Giải bóng đá cấp Khoa','3.1',5,5),
    ('Giải bóng đá cấp Trường','3.1',10,10),
    ('Giải bóng đá sinh viên','3.1',5,10),
])
def test_pdf_amounts_ignore_saved_legacy_ranges(title,code,lo,hi):
    r=evaluate(dict(title=title,expected_score_min=3,expected_score_max=5,score_estimate_source='DEFAULT_RANGE'))
    assert r['known'] and not r['official'] and r['conditional']
    assert (r['rule_code'],r['min'],r['max'])==(code,lo,hi)
    assert r['conditions']


@pytest.mark.parametrize('hours,points',[(2,5),(23,5),(24,10),(167,10),(168,15),(200,15)])
def test_only_explicit_actual_service_time(hours,points):
    r=evaluate(dict(title='Chiến dịch tình nguyện',description=f'Thời gian thực tế phục vụ: {hours} giờ.'))
    assert r['min']==r['max']==points and r['rule_code']=='4.3'


def test_event_span_not_actual_service():
    r=evaluate(dict(title='Chiến dịch tình nguyện mùa hè xanh',start_time='2027-01-01',end_time='2027-01-10',duration_minutes=12960))
    assert not r['known'] and r['min'] is None and r['rule_code']=='4.3'


@pytest.mark.parametrize('activity',[
    {},{'title':'Giao lưu chung'}, {'title':'Tuyển cộng tác viên ngày hội hiến máu'},
    {'title':'Cuộc thi bí ẩn','expected_score':10,'score_estimate_source':'POST_MENTION'},
    {'title':'Workshop chung chung','expected_score_min':3,'expected_score_max':5,'score_estimate_source':'PREDICTED_MODEL'},
    {'title':'Hiến máu','description':'Không cộng điểm rèn luyện'},
])
def test_no_generic_guess_or_keyword_approval(activity):
    r=se.estimate_for_activity(activity)
    assert not r['known'] and r['min'] is None and r['max'] is None
    assert se.format_range(r['min'],r['max'])=='Chưa đủ căn cứ'


def test_manual_override_is_never_labeled_pdf():
    r=evaluate(dict(title='Fixture',score_estimate_source='ADMIN_SET',expected_score_min=7,expected_score_max=9))
    assert r['source']=='ADMIN_SET' and r['rule_code'] is None
    assert 'Nhập tay' in r['label'] and not r['official']


def test_api_old_data_read_without_db_rewrite_and_unresolved_no_invented_points(db):
    aid=database.insert_activity(dict(title='Hiến máu nhân đạo',expected_score_min=3,expected_score_max=5,criterion_code='TC_3'),db)
    unknown=database.insert_activity(dict(title='Giao lưu chung',expected_score_min=3,expected_score_max=5,criterion_code='TC_3'),db)
    database.mark_activity_done(aid,db_path=db);database.mark_activity_done(unknown,db_path=db)
    app=FastAPI();app.include_router(activities.router,prefix='/api/v1')
    items=TestClient(app).get('/api/v1/activities').json()['items']
    item=next(i for i in items if i['id']==aid)
    assert item['score_range']=='10đ' and item['criterion_code']=='TC_4'
    assert item['scoring']['rule_code']=='4.2'
    assert next(i for i in items if i['id']==unknown)['score_range']=='Chưa đủ căn cứ'
    pred=pp.predict_progress(db)
    assert pred['totals']['min']==0 and pred['totals']['max']==10
    assert pred['totals']['n_activities']==2 and pred['totals']['n_unresolved_scores']==1
    assert database.get_activity(aid,db)['expected_score_min']==3


def test_survey_semester_once_and_planner_does_not_optimize_unknown(db):
    records=[]
    for i,title in enumerate(['Đánh giá môn học1','Đánh giá môn học2','Hoạt động chưa rõ']):
        aid=database.insert_activity(dict(title=title,criterion_code='TC_2',relevance_label=config.LABEL_POTENTIAL,
            start_time=f'2027-03-0{i+1} 08:00',end_time=f'2027-03-0{i+1} 10:00',location='Fixture'),db)
        database.mark_activity_done(aid,db_path=db)
    pred=pp.predict_progress(db)
    assert pred['totals']['max']==5
    candidates,rejected,_=pathway.prepare_candidates(database.get_activities(db_path=db),pd.DataFrame(),include_past=True)
    assert len(candidates)==1
    assert len(rejected)==2 and any('Chưa đủ căn cứ' in r['reason'] for r in rejected)


def declaration(status='not_included'):
    return dict(student_id='FIXTURE',semester='HK_TEST',current_total_score=57,target_score=90,
        officer_role='class_committee',officer_assessment='completed_well',officer_score_status='not_included',
        deduction_entries=[dict(code='6.1',count=7)],deduction_score_status=status)


def test_goal_add_subtract_and_no_double_count():
    r=profile_goal_forecast(declaration())
    assert r['score']==32 and r['base_score']==57 and r['deductions']==35
    assert profile_goal_forecast(declaration('included'))['score']==67
    assert profile_goal_forecast(declaration('unknown'))['score']==67
    assert profile_goal_forecast({**declaration(),'officer_score_status':'included'})['score']==22
    assert profile_goal_forecast(declaration(),group4_current=20)['score']==27
    assert profile_goal_forecast({**declaration(),'current_total_score':None})['score'] is None
    assert profile_goal_forecast({**declaration('included'),'current_total_score':99})['score']==100


def test_goal_api_group_context_and_official_base_unchanged(db):
    database.upsert_profile({**declaration(),'has_detailed_criteria':True},db)
    database.replace_criterion_progress('FIXTURE','HK_TEST',[dict(criterion_code='TC_4',current_score=20,max_score=25)],db)
    app=FastAPI();app.include_router(profile_routes.router,prefix='/api/v1');app.include_router(dashboard.router,prefix='/api/v1')
    client=TestClient(app)
    result=client.get('/api/v1/dashboard').json()
    assert result['goal_forecast']['score']==27 and result['goal_forecast']['officer_bonus']==5
    assert result['profile']['current_total_score']==57
    assert client.get('/api/v1/profile').json()['goal_forecast']['score']==27
    assert database.latest_profile(db)['current_total_score']==57


def test_public_predict_no_model_fallback():
    r=se.predict_new_activity({'title':'Sự kiện chưa rõ','duration_minutes':600,'organizer':'Đoàn trường'})
    assert r['source']=='REGULATION_UNRESOLVED' and r['max'] is None


def test_js_python_draft_math_parity():
    import itertools,json,subprocess
    from drl.regulation import DEDUCTION_SPECS
    cases=[]
    for base,status,officer_status,group4 in itertools.product([None,0,57,99],['unknown','included','not_included'],['unknown','included','not_included'],[None,20,25]):
        p={**declaration(status),'current_total_score':base,'officer_score_status':officer_status,
           'deduction_entries':[dict(code='6.1',count=7),dict(code='6.4',count=2,variant='report')]}
        cases.append(dict(p=p,group4=group4))
    output=subprocess.check_output(['node','--input-type=module','-e',"import {profileGoalForecast} from './frontend/src/components/profileGoalForecast.mjs';let s='';for await(const chunk of process.stdin)s+=chunk;const {cases,options}=JSON.parse(s);console.log(JSON.stringify(cases.map(c=>profileGoalForecast(c.p,options,c.group4))));"],input=json.dumps(dict(cases=cases,options=DEDUCTION_SPECS)).encode())
    actual=json.loads(output)
    for case,js in zip(cases,actual):
        py=profile_goal_forecast(case['p'],case['group4'])
        for key in ['score','base_score','officer_bonus','deductions','is_projected','officer_capped','group4_cap_known']:
            assert py[key]==js[key], (key,case,py,js)
