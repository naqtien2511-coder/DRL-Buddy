const enterWorkspace=require('./enter_workspace.cjs');
// All writes intercepted. Calendar HTML is produced by the actual Python builder.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const calendars=JSON.parse(execFileSync(process.env.PYTHON||'python',['-c',`import json
from datetime import date
from drl.calendar_view import build_week_grid, build_month_grid
items=[{'title':'Lập trình ứng dụng','day_of_week':'MON','start_time':'07:30','end_time':'09:30','room':'E307','kind':'class'},{'title':'Cuộc hẹn cá nhân','day_of_week':'MON','start_time':'08:00','end_time':'09:00','kind':'personal'}]
print(json.dumps({'week':build_week_grid(items,date(2026,11,30)),'empty_week':build_week_grid([],date(2026,11,30)),'month':build_month_grid([],2026,12)}))`],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'}));
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[],unexpected=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
  let signedIn=false,syncCount=0,profile={},schedule=[],weekPopulated=false,mergeMode='unknown',releaseML=null,calendarDelay=0;
  const activity={id:999,title:'Thông báo tổ chức Seminar “Nhóm aben tự do, nhóm tự do aben và các điều kiện hạng”',criterion_code:'TC_5',organizer:'Khoa Toán – Tin học, HCMUS',status:'NEEDS_HUMAN_REVIEW',label:'POTENTIAL_DRL',score_range:'3–5đ',start_time:'2026-12-10 09:00',end_time:'2026-12-10 11:00',location:'Phòng E307, 227 Nguyễn Văn Cừ',campus:'NVC',registration_url:'https://example.test/register',url:'https://example.test/post',preview:'Trong Toán học, liệu nhóm aben tự do và nhóm tự do aben có phải là cùng một khái niệm?'};
  await page.route('**/api/v1/**',async r=>{
   const req=r.request(),url=new URL(req.url()),key=url.pathname.split('/api/v1/')[1];
   if(req.method()!=='GET'){
    writes.push(key);
    if(key==='activities/merge')return r.fulfill({json:mergeMode==='unknown'?{ok:true}:{ok:true,result:{groups_merged:0,rows_deleted:0}}});
    if(key==='activities/purge')return r.fulfill({json:{ok:true,result:{deleted:0}}});
    if(key==='sync'){syncCount++;profile={student_id:'fixture',semester:'TEST',current_total_score:50,target_score:90};return r.fulfill({json:{ok:true,result:{student_id:'fixture',semester:'TEST',n_timetable:0,n_progress:0}}});}
    if(key==='ml/run'){await new Promise(resolve=>{releaseML=resolve;});return r.fulfill({json:{n_train:80,n_test:20,labels:[],metrics_ml:{accuracy:.9},metrics_baseline:{accuracy:.7}}});}
    unexpected.push(key);return r.fulfill({status:403,json:{detail:'No real mutation'}});
   }
   let json={};
   if(key==='auth/me')json={user:signedIn?{id:99,display_name:'Sinh viên thử nghiệm'}:null};
   if(key==='auth/config')json={google_ready:false};
   if(key==='dashboard')json={profile,sync_status:{count:syncCount,last_synced_at:syncCount?'2026-11-30T09:00:00Z':null},stats:{n_activities:20},totals:{min:3,max:5,max_score:100},progress_rows:[]};
   if(key==='activities')json={items:Array.from({length:20},(_,i)=>({...activity,id:999+i,criterion_code:`TC_${i%5+1}`})),total:20};
   if(/^activities\/\d+$/.test(key))json={...activity,overview:{has_content:true,intro:activity.preview,registration:['Đăng ký theo bài đăng gốc.'],notes:['Bắt buộc kiểm tra thời gian và điều kiện tham gia.'],source_text:activity.preview}};
   if(key==='criteria')json={items:[]};
   if(key==='schedule')json={items:schedule};
   if(key==='schedule/month')json={label:'Tháng 12 năm 2026',month:12,n_events:schedule.length,html:calendars.month};
   if(key==='schedule/week')json={week_start:'2026-11-30',n_events:schedule.length,html:weekPopulated?calendars.week:calendars.empty_week};
   if(key==='crawler/sources')json={sources:[],supported_sources:[],stats:{n_posts:0}};
   if(calendarDelay && ['schedule/week','schedule/month'].includes(key))await new Promise(resolve=>setTimeout(resolve,calendarDelay));
   return r.fulfill({json});
  });
  const base=process.env.BASE_URL||'http://127.0.0.1:20241';
  const open=async id=>{
   await page.setViewportSize({width:1440,height:900});
   if(id==='account'){await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();}else await page.locator(`[data-nav-id="${id}"]`).click();
   await page.locator(`[data-page="${id}"]`).waitFor();await page.waitForTimeout(350);
  };
  const out=process.env.EXPERIENCE_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
  await page.goto(base,{waitUntil:'networkidle'});await enterWorkspace(page);
  assert.match(await page.locator('.quick-start-checklist').innerText(),/Hoàn thành 0\/3/);
  await page.getByRole('button',{name:'Đăng nhập ngay',exact:true}).click();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('[data-page="login"]').count(),1);await page.locator('.login-back').click();
  await open('dashboard');await page.getByRole('button',{name:'Đồng bộ JSON',exact:true}).click();
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'account-sync');
  assert.equal(await page.locator('.sync-json-guide').getAttribute('open'),'');
  await page.locator('.account-guide a[href="#account-sync"]').click();await page.waitForTimeout(70);
  assert.ok((await page.locator('#account-sync').getAttribute('class')).includes('is-guided-focus'));
  await page.waitForTimeout(1600);assert.ok(!(await page.locator('#account-sync').getAttribute('class')).includes('is-guided-focus'));
  const guide=page.locator('.sync-json-guide');await guide.locator('summary').click();assert.equal(await guide.getAttribute('open'),null);
  await guide.locator('summary').click();assert.equal(await guide.locator('ol > li').count(),3);
  assert.equal(await guide.locator('[download]').getAttribute('href'),'/api/extension/download');
  assert.match(await guide.innerText(),/không nhập mật khẩu HCMUS/);
  // Upload is explicitly user-triggered and the sync request is a fixture.
  await page.locator('input[type="file"]').setInputFiles({name:'hcmus_sync.json',mimeType:'application/json',buffer:Buffer.from('{"fixture":true}')});
  await page.waitForTimeout(500);assert.equal(syncCount,1);
  await open('dashboard');assert.match(await page.locator('.quick-start-checklist').innerText(),/Hoàn thành 2\/3/);
  signedIn=true;await page.reload({waitUntil:'networkidle'});await enterWorkspace(page);assert.equal(await page.locator('.quick-start-checklist').count(),0);
  assert.equal(await page.locator('.forecast-profile-prompt').count(),0);
  profile={...profile,current_total_score:0};await page.reload({waitUntil:'networkidle'});await enterWorkspace(page);
  assert.match(await page.locator('.forecast-profile-prompt').innerText(),/đang là 0/);
  assert.doesNotMatch(await page.locator('.forecast-profile-prompt').innerText(),/Chưa có dữ liệu/);
  await open('crawler');await page.getByRole('button',{name:'Gộp bài trùng',exact:true}).click();
  const message='Đã hoàn tất kiểm tra và gộp các bài đăng trùng lặp.';
  await page.getByText(message,{exact:true}).waitFor();assert.equal(await page.getByText(message,{exact:true}).count(),1);
  assert.equal(await page.locator('.crawler-action-status').count(),0);
  assert.ok(await page.getByRole('button',{name:'Dọn bài hết hạn',exact:true}).isVisible());
  await page.waitForTimeout(5400);assert.equal(await page.getByText(message,{exact:true}).count(),0);
  await open('warehouse');
  await page.evaluate(()=>scrollTo(0,700));await page.waitForTimeout(150);
  assert.ok(Math.abs((await page.locator('.warehouse-filters').boundingBox()).y-16)<2,'real sticky filter stays top16');
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   const palettes=await page.locator('.activity-criterion').evaluateAll(es=>[...new Set(es.slice(0,5).map(e=>getComputedStyle(e).color))]);assert.equal(palettes.length,5);
   for(const width of [1440,1024,768,390,320]){
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const tile=await page.locator('.activity-entry').first().boundingBox(),score=await page.locator('.activity-aside').first().boundingBox();
    assert.ok(score.x>=tile.x&&score.x+score.width<=tile.x+tile.width+1,'score capsule contained');
    assert.ok(score.height<130,'no tall blank score column');
   }
  }
  await open('warehouse');await page.locator('.activity-tile').first().click();await page.locator('.brief-insight').first().waitFor();
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const width of [1440,1024,768,390,320]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
   if(out){await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:`${out}/activity-detail-${theme}.png`,fullPage:true});}
  }
  await open('schedule');assert.ok(await page.locator('.schedule-empty-guidance').isVisible());
  calendarDelay=900;await page.getByRole('button',{name:'Tuần',exact:true}).click();
  await page.locator('.schedule-calendar-viewport[aria-busy="true"]').waitFor();
  assert.equal(await page.locator('.calendar-swap').evaluate(e=>getComputedStyle(e).animationName),'calendar-leave');
  await page.locator('[data-calendar-view="week"]').waitFor();calendarDelay=0;await page.waitForTimeout(350);
  assert.ok((await page.locator('.schedule-calendar-viewport').boundingBox()).height<=562);
  const lines=await page.locator('.cal-cell').first().evaluate(e=>getComputedStyle(e).borderTopWidth);assert.equal(lines,'1px');
  await page.locator('.schedule-calendar-viewport').evaluate(e=>e.scrollTop=200);await page.waitForTimeout(100);
  const head=await page.locator('.cal-headrow').boundingBox(),viewport=await page.locator('.schedule-calendar-viewport').boundingBox();assert.ok(Math.abs(head.y-viewport.y)<3,'weekday header sticky inside scrollport');
  await page.getByRole('button',{name:'Tháng',exact:true}).click();await page.locator('[data-calendar-view="month"]').waitFor();
  await page.getByRole('button',{name:'Tuần',exact:true}).click();await page.locator('[data-calendar-view="week"]').waitFor();
  for(const width of [1440,768,390,320]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await page.locator('.schedule-calendar-viewport').isVisible());}
  await page.getByRole('button',{name:'Đồng bộ file JSON từ HCMUS →',exact:true}).click();await page.waitForTimeout(600);assert.equal(await page.evaluate(()=>document.activeElement.id),'account-sync');
  weekPopulated=true;schedule=[{id:1,event_type:'class',day_of_week:'MON',course_name:'Lập trình ứng dụng'}];
  await open('schedule');await page.getByRole('button',{name:'Tuần',exact:true}).click();await page.locator('.cal-event').first().waitFor();
  assert.equal(await page.locator('.schedule-empty-guidance').count(),0);
  const geometry=await page.locator('.cal-event').first().evaluate(e=>({top:parseFloat(e.style.top),height:parseFloat(e.style.height)}));assert.deepEqual(geometry,{top:84,height:112});
  if(out)await page.screenshot({path:`out/calendar-week.png`.replace('out',out),fullPage:true});
  await open('ml');await page.locator('.ml-launch .btn-primary').click();await page.locator('.ml-loading-preview').waitFor();
  assert.equal(await page.locator('.ml-launch .experience-spinner').evaluate(e=>getComputedStyle(e).animationName),'experience-spin');
  assert.equal(await page.locator('.ml-studio > .studio-empty').count(),0);
  assert.ok((await page.locator('.ml-loading-preview').boundingBox()).height<230);
  assert.equal(await page.locator('.ml-skeleton i').count(),9);
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.experience-spinner').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForTimeout(450);
  if(out)await page.screenshot({path:`${out}/ml-loading.png`,fullPage:true});
  await page.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
  assert.equal(await page.locator('.experience-spinner').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.equal(await page.locator('.ml-skeleton').evaluate(e=>getComputedStyle(e).animationName),'none');
  releaseML();await page.getByLabel('Bộ dữ liệu đánh giá',{exact:true}).waitFor();
  assert.equal(await page.locator('.ml-loading-preview').count(),0);assert.equal(await page.locator('.experience-spinner').count(),0);
  assert.deepEqual(unexpected,[]);assert.equal(writes.filter(k=>k==='ml/run').length,1);assert.deepEqual(errors,[]);
  console.log('PASS truthful checklist0/2/3+zero score,deep links/focus+1.5s ring,first-sync guide+explicit upload,toast-only5s,5 criterion colors,real sticky16px,score capsule bounds,detail320–1440,actual week grid/scroll/lines+event coordinates,month-week switches,ML spinner/skeleton/reduced-motion+cleanup,no real writes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
