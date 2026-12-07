"""Synthetic SQLite/API fixtures for self-declared deductions; no live sessions."""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from drl import config, database, ui_common, progress_predict as pp
from drl.academic_scope import academic_owner
from drl.regulation import deduction_forecast, DEDUCTION_SPECS
from backend.v1 import profile as routes, dashboard


@pytest.fixture
def db(tmp_path,monkeypatch):
    path=tmp_path/'deductions.sqlite';monkeypatch.setattr(config,'DB_PATH',path)
    database.init_db(path)
    return path


def body(entries=None,status='not_included'):
    return dict(student_id='DEDUCTION_FIXTURE',semester='HK_TEST',current_total_score=60,target_score=90,
                deduction_entries=entries or [],deduction_score_status=status)


@pytest.mark.parametrize('code,count,variant,points',[
    ('6.1',3,'absent',15),('6.2',1,'absent',15),('6.3',2,'absent',10),
    ('6.4',2,'absent',40),('6.4',2,'report',20),('6.5',1,'absent',10),
    ('6.6',1,'absent',20),('6.7',3,'absent',15),
])
def test_numeric_rules(code,count,variant,points):
    d=deduction_forecast(body([dict(code=code,count=count,variant=variant)]))
    assert d['applied_points']==points and d['declared_points']==points
    assert d['official'] is False and d['source']=='SELF_DECLARED'


@pytest.mark.parametrize('status,expected',[('unknown',0),('included',0),('not_included',10)])
def test_status_not_applied_without_confirmation(db,status,expected):
    database.upsert_profile(body([dict(code='6.1',count=2)],status),db)
    pred=pp.predict_progress(db)
    assert pred['totals']['deductions']==expected
    assert pred['totals']['max']==-expected
    assert pred['totals']['n_activities']==0
    assert database.latest_profile(db)['current_total_score']==60
    if expected: assert 'trừ 10' in pp.summarize(pred)


def test_roundtrip_owner_and_semester_preservation(db):
    app=FastAPI();app.include_router(routes.router,prefix='/api/v1');app.include_router(dashboard.router,prefix='/api/v1')
    client=TestClient(app)
    with academic_owner('user:deduction_fixture_a'):
        r=client.put('/api/v1/profile',json=body([dict(code='6.4',count=2,variant='report')]))
        assert r.status_code==200,r.text
        assert r.json()['profile']['deduction_entries'][0]['variant']=='report'
        d=client.get('/api/v1/dashboard').json()
        assert d['totals']['max']==-20 and d['deductions']['entries'][0]['rate']==10
        assert len(d['deduction_options'])==7
        database.init_db(db)
        assert database.latest_profile(db)['deduction_entries'][0]['count']==2
        database.update_profile_target('DEDUCTION_FIXTURE','HK_TEST',95,db)
        assert database.latest_profile(db)['deduction_entries'][0]['count']==2
        assert pp.predict_progress(db,semester='OTHER')['totals']['deductions']==0
    with academic_owner('user:deduction_fixture_b'):
        assert database.latest_profile(db)=={}
        database.upsert_profile(body(),db)
        assert pp.predict_progress(db)['totals']['deductions']==0


@pytest.mark.parametrize('entry',[
    {'code':'6.1','count':0},{'code':'6.1','count':-1},{'code':'6.1','count':1.5},
    {'code':'6.1','count':True},{'code':'6.1','count':'2'},{'code':'6.1','count':1001},
    {'code':'6.2','count':2},{'code':'6.5','count':2},{'code':'6.6','count':2},
    {'code':'WRONG','count':1},{'code':'6.4','count':1,'variant':'other'},
    {'code':'6.1','count':1,'variant':'report'}, {'code':'6.1','count':1,'points':100},
])
def test_reject_invalid_or_client_defined_points(db,entry):
    app=FastAPI();app.include_router(routes.router,prefix='/api/v1');client=TestClient(app)
    assert client.put('/api/v1/profile',json=body([entry])).status_code==422
    assert database.latest_profile(db)=={}


def test_duplicate_rules_rejected_and_helper_defensive(db):
    entries=[dict(code='6.1',count=2)]*2
    app=FastAPI();app.include_router(routes.router,prefix='/api/v1');client=TestClient(app)
    assert client.put('/api/v1/profile',json=body(entries)).status_code==422
    assert deduction_forecast(body(entries))['applied_points']==10
    assert deduction_forecast(body([dict(code='6.1',count=-2)]))['applied_points']==0


def test_sync_reconfirms_but_schedule_only_retains_and_never_mutates_official(db):
    database.upsert_profile(body([dict(code='6.3',count=1)]),db)
    base=dict(sync_source='HCMUS_CHROME_EXTENSION_V1',student_profile=dict(student_id='DEDUCTION_FIXTURE',semester='HK_TEST'),drl_progress=[],timetable=[])
    ui_common.apply_sync_payload(base,db_path=db)
    assert database.latest_profile(db)['deduction_score_status']=='not_included'
    base['student_profile']['current_total_score']=55
    ui_common.apply_sync_payload(base,db_path=db)
    p=database.latest_profile(db)
    assert p['deduction_score_status']=='unknown' and p['deduction_entries'][0]['code']=='6.3'
    assert p['current_total_score']==55
    assert pp.predict_progress(db)['totals']['deductions']==0


def test_subtract_after_group_caps_before_total_cap(db):
    database.upsert_profile(body([dict(code='6.6',count=1)]),db)
    for code in ['TC_1','TC_2','TC_3','TC_4','TC_5']:
        aid=database.insert_activity(dict(title=f'Fixture {code}',criterion_code=code,relevance_label='POTENTIAL_DRL',
            expected_score_min=40,expected_score_max=40,score_estimate_source='ADMIN_SET'),db)
        database.mark_activity_done(aid,db_path=db)
    pred=pp.predict_progress(db)
    assert pred['totals']['positive_min']==130
    assert pred['totals']['uncapped_min']==110  #130 -20, then cap100; NOT100-20.
    assert pred['totals']['min']==pred['totals']['max']==100
    assert 'Cảnh cáo' in pred['totals']['discipline_note']
    assert database.latest_profile(db)['current_total_score']==60


def test_bonus_and_deductions_distinct_and_removable(db):
    database.upsert_profile({**body([dict(code='6.1',count=1)]),
        'officer_role':'class_committee','officer_assessment':'completed_well','officer_score_status':'not_included'},db)
    pred=pp.predict_progress(db)
    assert pred['totals']['max']==5
    assert next(r for r in pred['rows'] if r['criterion_code']=='TC_4')['pred_max']==10
    database.upsert_profile({**body([]),'officer_score_status':'not_included'},db)
    assert pp.predict_progress(db)['totals']['max']==10


def test_additive_migration_and_default_unknown(db):
    database.upsert_profile(body(),db)
    with database.transaction(db) as conn:
        conn.execute('ALTER TABLE StudentProfile DROP COLUMN deduction_entries')
        conn.execute('ALTER TABLE StudentProfile DROP COLUMN deduction_score_status')
    database.init_db(db);database.init_db(db)
    p=database.latest_profile(db)
    assert p['deduction_entries']==[] and p['deduction_score_status']=='unknown'
    assert p['current_total_score']==60
