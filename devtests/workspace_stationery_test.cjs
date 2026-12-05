const enterWorkspace=require('./enter_workspace.cjs');
// Local-only redesign regression. POST results are fixtures, never real training/writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const errors=[],unexpected=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  let resultMode='success';
  const ml={n_train:80,n_test:20,labels:['POTENTIAL_DRL','NOT_RELEVANT'],cv_scores:[.8,.9],metrics_ml:{accuracy:.9,f1_macro:.88},metrics_baseline:{accuracy:.7,f1_macro:.68},confusion_ml:[[9,1],[1,9]],confusion_baseline:[[7,3],[3,7]],report_ml:{POTENTIAL_DRL:{precision:.9,recall:.9,'f1-score':.9,support:10}},top_features:[['sinh viên',.82]]};
  const roadmap={net_selection:{n:1,total_gross_score:4,total_net_value:3.5},excluded_conflicts:[],cost_summary:{total_time_minutes:60},route:[{id:999,title:'Hội thảo kỹ năng sinh viên',start_time:'2026-12-01 08:00',end_time:'2026-12-01 09:00',criterion_code:'TC_2',location:'Hội trường',campus:'Nguyễn Văn Cừ',expected_score:4,net_value:3.5,explanation:{reason:'Phù hợp ngân sách đã chọn',net_selected:true,gross_score:4,cost_points:.5,net_value:3.5}}]};
  await page.route('**/api/v1/**',async r=>{
   const req=r.request(),path=new URL(req.url()).pathname.split('/api/v1/')[1];
   if(req.method()!=='GET'){
    if(['ml/run','roadmap/optimize'].includes(path)){
     requests.push({path,body:req.postDataJSON()});
     await new Promise(resolve=>setTimeout(resolve,220));
     if(resultMode==='error')return r.fulfill({status:503,json:{detail:'Máy chủ thử nghiệm tạm bận'}});
     return r.fulfill({json:path==='ml/run'?ml:roadmap});
    }
    unexpected.push(path);return r.fulfill({status:403,json:{detail:'No real mutation allowed'}});
   }
   let data;
   if(path==='auth/me')data={user:null};
   if(path==='auth/config')data={google_ready:false};
   if(path==='dashboard')data={profile:{},stats:{n_activities:1},totals:{},progress_rows:[]};
   if(path==='activities')data={items:[{id:999,title:'Hội thảo kỹ năng sinh viên',criterion_code:'TC_2',label:'POTENTIAL_DRL',status:'NONE'}],total:1};
   if(path==='criteria')data={items:[{code:'TC_1',name:'Trách nhiệm sinh viên',description:'Đối chiếu quy chế chính thức trước khi khai báo.',category:'Học tập',max_score:20,mandatory:1}]};
   if(path==='schedule')data={items:[]};
   if(path==='crawler/sources')data={sources:[],supported_sources:[{key:'fixture',name:'Nguồn trường'}],stats:{n_posts:2}};
   return data===undefined?r.continue():r.fulfill({json:data});
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(page);
  const open=async id=>{
   await page.setViewportSize({width:1440,height:1000});
   if(id==='account'){await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();}else await page.locator(`[data-nav-id="${id}"]`).click();
   await page.locator(`[data-page="${id}"]`).waitFor();
   await page.waitForTimeout(240);
  };
  const tabs=['crawler','ingest','warehouse','schedule','pathway','criteria','ml','account','settings'];
  const out=process.env.WORKSPACE_SCREENSHOTS;
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const id of tabs){
    await open(id);
    const root=page.locator(`[data-page="${id}"]`);
    assert.ok((await root.getAttribute('class')).includes('workspace-page'));
    assert.equal(await root.locator('[data-workspace-design="stationery-v1"]').count(),1);
    assert.equal(await root.locator('.banner-title-row [data-workspace-sticker]').getAttribute('data-workspace-sticker'),id);
    for(const width of [1440,1024,768,390,320]){
     await page.setViewportSize({width,height:1000});
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${id}/${theme}/${width} no overflow`);
     for(const selector of ['.ui-stat-label','.ui-stat-value','.banner-eyebrow','.studio-eyebrow','.fld']){
      const styles=await root.locator(selector).evaluateAll(es=>es.filter(e=>e.getClientRects().length).map(e=>({size:parseFloat(getComputedStyle(e).fontSize),weight:Number(getComputedStyle(e).fontWeight)})));
      assert.ok(styles.every(s=>s.size>=12.5),`${id}/${width}/${selector} caption floor`);
      if(selector==='.ui-stat-label'||selector==='.fld')assert.ok(styles.every(s=>s.weight>=700),`${id}/${selector} bold labels`);
     }
     for(const e of await root.locator('.card:not(.warehouse-filters):not(.criteria-search-panel)').all()){
      const bg=await e.evaluate(e=>getComputedStyle(e).backgroundColor);
      assert.ok(!bg.startsWith('rgba('),`${id} reading surface opaque: ${bg}`);
     }
    }
    if(out&&['crawler','settings','ingest'].includes(id)){
     await page.setViewportSize({width:1440,height:1000});
     await page.screenshot({path:`${out}/${id}-${theme}.png`,fullPage:true});
    }
   }
  }
  await open('pathway');
  const optimize=page.locator('.studio-action-row .btn-primary');
  await page.getByLabel('Ngân sách thời gian (phút)',{exact:true}).fill('720');
  assert.equal(requests.length,0,'editing must not submit');
  await optimize.click();assert.ok(await optimize.isDisabled());
  await page.getByRole('heading',{name:'Lộ trình gợi ý',exact:true}).waitFor();
  assert.equal(requests.length,1);
  assert.equal(requests[0].body.params.time_budget_minutes,720);
  assert.equal(requests[0].body.params.effort_budget,40);
  assert.equal(requests[0].body.include_past,false);
  assert.equal(await page.locator('.ui-stat-value').nth(1).innerText(),'4.0');
  await page.getByText('Vì sao gợi ý hoạt động này?',{exact:true}).click();
  await page.getByText('Phù hợp ngân sách đã chọn',{exact:true}).waitFor();
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'result no overflow');}
  if(out)await page.screenshot({path:`${out}/pathway-result-dark.png`,fullPage:true});
  await open('ml');
  const benchmark=page.getByRole('button',{name:'Chạy benchmark',exact:true});
  await benchmark.click();assert.ok(await page.getByRole('button',{name:'Đang chạy benchmark…'}).isDisabled());
  await page.getByLabel('Bộ dữ liệu đánh giá',{exact:true}).waitFor();
  assert.equal(requests.length,2);
  assert.equal(await page.locator('.ui-stat-value').first().innerText(),'80');
  assert.equal(await page.locator('.ui-stat-value').nth(3).innerText(),'0.850');
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`ML result ${width}`);}
   if(out)await page.screenshot({path:`${out}/ml-result-${theme}.png`,fullPage:true});
  }
  resultMode='error';await benchmark.click();
  await page.locator('.studio-alert.is-error').waitFor();
  assert.equal(await page.locator('.ui-stat-value').first().innerText(),'80','failed retry preserves prior results');
  assert.equal(await benchmark.isDisabled(),false);
  await open('dashboard');assert.equal(await page.locator('.workspace-page').count(),0);
  assert.equal(await page.locator('.mockup-kpi').count(),4);
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
  console.log('PASS nine redesigned rooms,original art,caption floor+bold labels,opaque surfaces,320–1440 light/dark,explicit-only pathway/ML fixture payloads+singleflight+results+retry,unchanged dashboard,no real mutations/errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
