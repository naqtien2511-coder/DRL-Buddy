// Actual Python scoring/cost serializer, synthetic records, all browser APIs intercepted.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const fixture=JSON.parse(execFileSync('python',['-c',`
import json
from datetime import datetime,timedelta
from fastapi import FastAPI
from fastapi.testclient import TestClient
from backend.v1 import roadmap
from drl import optimization_problem as op,config,regulation
from drl.activity_scoring import evaluate
items=[]
for i in range(3):
 title=['Seminar Xác suất – Thống kê: Logistic Regression Model For Differentially-Private Matrix Masking Data','Workshop kỹ năng thuyết trình','Tập huấn Trí tuệ nhân tạo bằng tư duy Toán học'][i]
 start=datetime(2027,3,1+i*6,8);end=start+timedelta(minutes=120 if i<2 else 5760)
 items.append(dict(id=991+i,title=title,start_time=str(start)[:16],end_time=str(end)[:16],_start=start,_end=end,location='Hội trường B',campus='NVC',_campus='NVC',criterion_code='TC_1',expected_score=4,_score=5,_score_min=0,_score_max=5,_difficulty=2,scoring=evaluate({'title':title})))
app=FastAPI();app.include_router(roadmap.router,prefix='/api/v1')
responses=[]
for weight in [.01,1]:
 params={**config.COST_PARAMS_DEFAULT,'lambda_time':weight}
 enriched=[op.enrich_cost(a,params) for a in items];net=op.net_greedy_selection(enriched,{},params)
 result=dict(problem={'name_vi':'Fixture'},params=params,cost_summary={},comparison={},route_activities=enriched,candidates_enriched=enriched,net_selection=net,excluded_conflicts=[{'id':90,'title':'Fixture trùng giờ','reason':'Trùng lịch học','lesson':'Môn kiểm thử'}],excluded_missing=[])
 roadmap.op.solve_optimization=lambda **kwargs:result
 responses.append(TestClient(app).post('/api/v1/roadmap/optimize',json={}).json())
activity={k:v for k,v in items[2].items() if not k.startswith('_')};activity.update(scoring=evaluate(activity),score_range='5đ',label='POTENTIAL_DRL',status='NEEDS_HUMAN_REVIEW',organizer='Khoa Toán - Tin học',preview='Khám phá các công cụ AI trong học tập.',registration_url='https://example.test/register')
print(json.dumps(dict(normal=responses[0],empty=responses[1],regulation=regulation.reference(),activity=activity)))
`],{encoding:'utf8'}));
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true,introSound:false}));});
 await p.route('**/api/v1/**',async route=>{const req=route.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
  if(req.method()!=='GET'){
   if(key!=='roadmap/optimize')return route.fulfill({status:403,json:{detail:'No writes'}});
   const body=req.postDataJSON();requests.push(body);await new Promise(r=>setTimeout(r,100));return route.fulfill({json:body.params.lambda_time>=1?fixture.empty:fixture.normal});
  }
  const profile={student_id:'FIXTURE',semester:'HK_TEST',current_total_score:57,target_score:90};
  const json=key==='auth/me'?{user:{id:999,username:'fixture',display_name:'Fixture'}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile,stats:{},sync_status:{count:0},progress_rows:fixture.regulation.groups.map(g=>({criterion_code:g.code,name:g.name,max_score:g.max_score,pred_min:g.code==='TC_4'?10:0,pred_max:g.code==='TC_4'?10:0,n_activities:0})),totals:{n_activities:0,min:10,max:10,officer_bonus:10,declared_deductions:35,deductions:0,deduction_status:'included',discipline_note:'Khiển trách: xếp loại không quá Khá.'},deductions:{entries:[{code:'6.5',title:'Khiển trách',count:1,rate:10,points:10}]}}:key==='schedule'?{items:[{event_type:'school'}]}:key==='activities'?{items:[fixture.activity],total:1}:key.startsWith('activities/')?{overview:{has_content:true,intro:'Khám phá các công cụ AI trong học tập và rèn luyện tư duy phản biện.',highlights:['Thực hành tư duy toán học với công cụ AI.'],preparation:['Mang máy tính cá nhân để thực hành.'],audience:['Sinh viên quan tâm AI.'],notes:[],source_text:'Thông báo kiểm thử đầy đủ, giữ nguyên thông tin.'}}:{};
  return route.fulfill({json});
 });
 const dir='/home/user/.cache/reading-plan';fs.mkdirSync(dir,{recursive:true});
 const fit=async(name,selector)=>{await p.waitForTimeout(550);for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){await p.setViewportSize({width,height:1000});await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await p.waitForTimeout(100);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${name} fits ${theme}/${width}`);if([1440,390].includes(width))await p.locator(selector).screenshot({path:`${dir}/${name}-${theme}-${width}.png`});}await p.setViewportSize({width:1440,height:1000});};
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.forecast').waitFor();
 assert.match(await p.locator('#forecast-title').innerText(),/Điểm dự kiến theo phần/);
 assert.doesNotMatch(await p.getByTestId('deduction-forecast').innerText(),/chưa áp dụng/);
 assert.match(await p.getByTestId('deduction-forecast').innerText(),/Đã tính.*không trừ lại/);
 assert.equal(await p.locator('.forecast-how').evaluate(e=>e.open),false);await fit('forecast','.forecast');
 await p.locator('[data-nav-id="pathway"]').click();await p.getByRole('button',{name:'Tối ưu hóa',exact:true}).click();
 await p.locator('.plan-animated-timeline>li').first().waitFor();
 assert.equal(requests[0].params.lambda_time,.01);assert.equal(requests[0].params.lambda_distance,.02);assert.equal(requests[0].params.home_campus,'NVC');
 assert.equal(await p.locator('.plan-animated-timeline>li').count(),2);assert.equal(await p.locator('.ui-stat-value').first().innerText(),'2');
 assert.equal(await p.locator('.ui-stat-value').nth(1).innerText(),'10đ');
 assert.ok(await p.locator('.plan-animated-timeline>li').first().evaluate(e=>e.getAnimations().length>0),'timeline has reveal motion');
 await fit('plan-net','.pathway-results');
 await p.getByRole('button',{name:/Ưu tiên điểm/}).click();assert.equal(await p.locator('.plan-animated-timeline>li').count(),3);assert.equal(await p.locator('.ui-stat-value').first().innerText(),'3');assert.equal(await p.locator('.ui-stat-value').nth(1).innerText(),'15đ');
 assert.match(await p.locator('.plan-reading-note').innerText(),/không áp dụng ngân sách/);

 const longItem=p.locator('.plan-animated-timeline>li').last(),ex=longItem.locator('.route-explanation');
 assert.equal(await ex.evaluate(e=>e.open),false);await ex.locator(':scope > summary').click();await p.waitForTimeout(350);
 assert.match(await ex.locator('.route-verdict').innerText(),/Chưa phù hợp/);
 assert.match(await ex.locator('.route-duration-review').innerText(),/96 giờ/);
 assert.match(await ex.locator('.route-time-context').innerText(),/96 giờ/);
 const formula=ex.locator('.route-formula-details');assert.equal(await formula.evaluate(e=>e.open),false);
 assert.match(await ex.locator('.route-model-disclaimer').innerText(),/không trừ vào điểm ĐRL/);
 await fit('route-readable','.pathway-results');await formula.locator(':scope > summary').click();await p.waitForTimeout(350);
 assert.equal(await ex.evaluate(e=>e.open),true,'nested click must not close outer disclosure');
 assert.match(await formula.innerText(),/5.760/);assert.match(await formula.innerText(),/Tổng chi phí/);
 await fit('route-formula','.pathway-results');
 await formula.locator(':scope > summary').focus();await p.keyboard.press('Enter');await p.waitForTimeout(350);assert.equal(await formula.evaluate(e=>e.open),false);
 await p.emulateMedia({reducedMotion:'reduce'});await formula.locator(':scope > summary').click();assert.equal(await formula.evaluate(e=>e.getAnimations().length),0);await p.emulateMedia({reducedMotion:'no-preference'});
 await p.locator('.studio-advanced>summary').first().click();await p.getByRole('spinbutton',{name:'Thời gian (điểm/phút)',exact:true}).fill('1');await p.getByRole('button',{name:'Tối ưu hóa',exact:true}).click();await p.locator('.plan-empty-result').waitFor();
 assert.equal(await p.locator('.ui-stat-value').count(),0,'no meaningless three zero cards for empty NET');assert.match(await p.locator('.plan-empty-result').innerText(),/không phải lỗi hiển thị/);await fit('plan-empty','.pathway-results');
 await p.locator('[data-nav-id="warehouse"]').click();await p.getByLabel('Lọc theo phần',{exact:true}).selectOption('TC_1');await p.locator('[data-activity-id="993"]').click();await p.locator('.activity-rule-disclosure').waitFor();
 assert.match(await p.locator('.activity-rule-disclosure>summary').innerText(),/Phần 1 · Tiêu chí 3 · Mục 1.9/);
 assert.equal(await p.locator('.activity-rule-disclosure').evaluate(e=>e.open),false);
 assert.match(await p.locator('.brief-fact-score').innerText(),/\+5đ/);assert.equal(await p.locator('.brief-fact-deadline').count(),0);
 assert.equal(await p.locator('.activity-admin-fields').evaluate(e=>e.open),false);
 await fit('activity-reading','.activity-brief-card');
 await p.locator('.activity-rule-disclosure>summary').click();await p.waitForTimeout(330);assert.match(await p.locator('.activity-rule-disclosure').innerText(),/Sự chủ động tham gia nghiên cứu khoa học/);assert.ok((await p.locator('.activity-rule-disclosure a').getAttribute('href')).endsWith('#page=10'));
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('.activity-rule-disclosure>summary').click();assert.equal(await p.locator('.activity-rule-disclosure').evaluate(e=>e.getAnimations().length),0);
 assert.deepEqual(errors,[]);assert.equal(requests.length,2);
 console.log('PASS conclusion-first route, human hours, long-duration caution, nested disclosure, keyboard/reduced-motion, compact forecast, included wording, actual0.01/0.02 defaults, matching NET/GROSS lists+totals, animation, honest empty/no three zero cards,3-fact progressive activity view and PDF1.9/criterion3/part1,320–1440 light/dark; mocked browser APIs');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
