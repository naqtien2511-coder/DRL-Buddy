"""Audited PDF hierarchy, consistent model units, API display basis and travel feasibility."""
import json,subprocess
from datetime import datetime,timedelta
from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest
from pydantic import ValidationError
from drl import config,pathway,optimization_problem as op,regulation
from drl.activity_scoring import evaluate
from backend.schemas import CostParams
from backend.v1 import roadmap


def test_every_rule_has_pdf_part_and_correct_criterion_hierarchy():
    for rule in regulation.RULES:
        context=regulation.rule_context(rule['code'])
        assert context['part_number']==int(rule['code'].split('.')[0])
        assert context['part_title']
        if context['part_number']<6: assert context['criterion_numbers']
    c=regulation.rule_context('1.9')
    assert c['criterion_number']==3 and c['group_code']=='TC_1'
    assert c['criterion_title']=='Sự chủ động tham gia nghiên cứu khoa học và các hoạt động học thuật ngoại khóa'
    assert c['source_url'].endswith('#page=10')
    assert regulation.rule_context('4.7')['criterion_number']==10
    assert regulation.rule_context('3.4')['criterion_numbers']==[5,6]
    assert regulation.rule_context('3.14')['criterion_numbers']==[5,6,7]


@pytest.mark.parametrize('title',[
 'Thông báo tổ chức Chương trình tập huấn sinh viên “Làm chủ Trí tuệ nhân tạo bằng tư duy Toán học” | CHUYÊN ĐỀ B',
 'Thông báo Seminar Xác suất – Thống kê: Logistic Regression Model For Differentially-Private Matrix Masking Data',
 'Seminar Nhóm aben tự do và nhóm tự do aben',
])
def test_actual_academic_title_shapes_are_five_points_criterion3_part1(title):
    s=evaluate(dict(title=title,criterion_code='TC_3',expected_score=4))
    assert (s['rule_code'],s['min'],s['max'],s['part_number'],s['criterion_number'],s['criterion_code'])==('1.9',5,5,1,3,'TC_1')
    assert not s['official'] and s['conditional']


def test_topic_in_description_but_not_school_name_alone():
    assert evaluate(dict(title='Seminar Nhận diện cấu trúc mới',description='Báo cáo viên trình bày kết quả nghiên cứu mới.'))['rule_code']=='1.9'
    assert not evaluate(dict(title='Workshop chưa rõ nội dung',organizer='ĐH Khoa học Tự nhiên'))['known']


def test_frontend_backend_defaults_share_minutes_not_hundredfold_penalty():
    text=subprocess.check_output(['node','--input-type=module','-e',"import {PLAN_DEFAULTS} from './frontend/src/components/pathwayPlan.mjs';console.log(JSON.stringify(PLAN_DEFAULTS));"])
    values=json.loads(text)
    for key,value in config.COST_PARAMS_DEFAULT.items(): assert values[key]==value,key
    c=op.enrich_cost(dict(id=1,expected_score=5,duration_minutes=120,campus='NVC',_difficulty=2),values)
    assert c['travel_from_home']==0 and c['time_points']==1.35
    assert c['net_value']==3.05
    assert op.net_greedy_selection([c],{},values)['n']==1
    expensive=op.enrich_cost(dict(id=1,expected_score=5,duration_minutes=120,campus='NVC',_difficulty=2),{**values,'lambda_time':1})
    assert op.net_greedy_selection([expensive],{},{**values,'lambda_time':1})['n']==0
    assert pathway.travel_minutes('Nguyễn Văn Cừ','NVC')==0


@pytest.mark.parametrize('key',['lambda_time','lambda_distance','lambda_difficulty','time_budget_minutes','effort_budget','buffer_minutes'])
def test_negative_costs_or_budgets_not_accepted(key):
    with pytest.raises(ValidationError): CostParams(**{key:-1})


def test_net_respects_transfer_and_buffer_not_just_overlap():
    start=datetime(2027,3,1,8)
    def item(aid,s,e,campus):
        return op.enrich_cost(dict(id=aid,title='Fixture',expected_score=10,_start=s,_end=e,_campus=campus,_difficulty=1),config.COST_PARAMS_DEFAULT)
    a=item(1,start,start+timedelta(hours=1),'NVC')
    b=item(2,start+timedelta(hours=1,minutes=30),start+timedelta(hours=2),'Linh Trung')
    result=op.net_greedy_selection([a,b],{},config.COST_PARAMS_DEFAULT)
    assert result['n']==1
    assert any('di chuyển' in reason for r in result['rejected_due_to_cost'] for reason in r['reasons'])
    assert op.net_greedy_selection([a,item(3,start+timedelta(hours=2),start+timedelta(hours=3),'Linh Trung')],{},config.COST_PARAMS_DEFAULT)['n']==2


def test_net_api_rows_use_evaluated_points_and_explicit_basis(monkeypatch):
    a=op.enrich_cost(dict(id=5,title='Hội thảo kỹ năng học tập',start_time='2027-03-01 08:00',end_time='2027-03-01 10:00',expected_score=4,_score=5,_score_min=0,_score_max=5,duration_minutes=120,campus='NVC',criterion_code='TC_1'),config.COST_PARAMS_DEFAULT)
    net=op.net_greedy_selection([a],{},config.COST_PARAMS_DEFAULT)
    result=dict(problem=dict(name_vi='Fixture'),params=config.COST_PARAMS_DEFAULT,cost_summary={},comparison={},route_activities=[a],candidates_enriched=[a],net_selection=net,excluded_conflicts=[])
    monkeypatch.setattr(roadmap.op,'solve_optimization',lambda **kwargs:result)
    app=FastAPI();app.include_router(roadmap.router,prefix='/api/v1')
    body=TestClient(app).post('/api/v1/roadmap/optimize',json={}).json()
    chosen=body['net_selection']['activities']
    assert len(chosen)==body['net_selection']['n']==1
    assert chosen[0]['expected_score']==5 and chosen[0]['score_max']==5
    assert chosen[0]['scoring']['criterion_number']==3
    assert chosen[0]['explanation']['basis']=='net'
    assert body['route'][0]['explanation']['basis']=='gross'


@pytest.mark.parametrize('activity,rule,criterion',[
 ({'title':'Cuộc thi Tuổi trẻ hiểu đúng HIV/AIDS'},'4.6',10),
 ({'title':'Cuộc thi khoa học chính trị cấp Khoa'},'3.1',5),
 ({'title':'Hội thao thể dục thể thao Trường Đại học Khoa học Tự nhiên'},'3.1',5),
 ({'title':'Hội thi tìm hiểu Hiến pháp'},'4.6',10),
])
def test_specific_pdf_rules_before_generic_academic_keywords(activity,rule,criterion):
    s=evaluate(activity)
    assert s['rule_code']==rule and s['criterion_number']==criterion
