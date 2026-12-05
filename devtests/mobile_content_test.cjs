const enterWorkspace=require('./enter_workspace.cjs');
// Content-first mobile regression. Every mutation is blocked; fixtures only.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try {
  const p=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
  const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
  const items=[{id:999,title:'Hoạt động tình nguyện sinh viên',organizer:'Đoàn trường',criterion_code:'TC_1',done:true,label:'POTENTIAL_DRL',status:'NONE'},{id:998,title:'Hội thảo kỹ năng',criterion_code:'TC_2',label:'VERIFIED_DRL',status:'VERIFIED'}];
  await p.route('**/api/v1/**',r=>{
   const u=new URL(r.request().url()),path=u.pathname.split('/api/v1/')[1];
   if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Test blocks all mutations'}});}
   let data;
   if(path==='activities'){const matches=items.filter(i=>(!u.searchParams.get('label')||i.label===u.searchParams.get('label'))&&(!u.searchParams.get('q')||i.title.includes(u.searchParams.get('q'))));data={items:matches,total:matches.length};}
   if(path==='auth/me')data={user:null};
   if(path==='auth/config')data={google_ready:false};
   if(path==='dashboard')data={profile:{},stats:{},totals:{},progress_rows:[]};
   if(path==='criteria')data={items:[{code:'TC_1',name:'Trách nhiệm sinh viên',category:'Học tập',max_score:20,mandatory:1}]};
   if(path==='schedule')data={items:[]};
   if(path==='schedule/month')data={label:'Tháng 12 năm 2026',month:12,html:'<div class="mcal-grid"><div class="mcal-cell"><span class="mcal-num">1</span><span class="mcal-chip">07:30 · Toán</span></div></div>'};
   if(path==='crawler/sources')data={sources:[],supported_sources:[{key:'fixture',name:'Nguồn trường'}],stats:{n_posts:2}};
   return data!==undefined?r.fulfill({json:data}):r.continue();
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  const open=async id=>{await p.locator('[data-mobile-nav="more"]').click();await p.locator(`[data-mobile-menu="${id}"]`).click();await p.locator(`[data-page="${id}"]`).waitFor();await p.waitForTimeout(300);};
  const above=async(selector,minimum=25)=>{const box=await p.locator(selector).first().boundingBox(),nav=await p.locator('.mobile-navigation').boundingBox();assert.ok(box&&box.y>=0&&box.y+minimum<nav.y,`${selector} above fold: ${JSON.stringify(box)}`);};
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const [width,height]of [[320,568],[390,844],[768,900],[1023,768]]){
    await p.setViewportSize({width,height});await open('warehouse');await p.locator('[data-activity-id="999"]').waitFor();
    await above('.activity-title',45);
    assert.equal(await p.evaluate(()=>scrollY),0);
    assert.equal(await p.getByLabel('Phân loại ĐRL',{exact:true}).isVisible(),false);
    assert.equal(await p.locator('.warehouse-pagination[data-position="top"]').isVisible(),false);
    assert.ok(await p.locator('.warehouse-pagination[data-position="bottom"]').isVisible());
    const hero=await p.locator('.section-banner').boundingBox(),toolbar=await p.locator('.account-toolbar').boundingBox();
    assert.ok(hero.height<150&&hero.y>=toolbar.y+toolbar.height,'compact banner clears account toolbar');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal page overflow');
    if(width===390)await p.screenshot({path:`/home/user/pwtest/content-first-warehouse-${theme}.png`});
   }
  }
  await p.setViewportSize({width:320,height:568});await open('warehouse');
  const toggle=p.locator('.mobile-filter-toggle');await toggle.click();
  await p.getByLabel('Lọc theo tiêu chí',{exact:true}).selectOption('TC_1');
  await p.getByLabel('Phân loại ĐRL',{exact:true}).selectOption('POTENTIAL_DRL');
  await p.locator('.warehouse-done-filter').click();
  assert.match(await toggle.innerText(),/3/);await toggle.click();
  assert.equal(await p.getByLabel('Phân loại ĐRL',{exact:true}).isVisible(),false);
  await toggle.click();await p.getByRole('button',{name:'Xóa bộ lọc (3)',exact:true}).click();
  assert.equal(await p.getByLabel('Lọc theo tiêu chí',{exact:true}).inputValue(),'');
  assert.equal(await p.locator('.warehouse-done-filter').getAttribute('aria-pressed'),'false');
  await toggle.click();await p.getByRole('textbox',{name:'Tìm hoạt động của bạn'}).fill('Không tồn tại');
  await p.getByText('Chưa tìm thấy hoạt động phù hợp',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Xóa bộ lọc',exact:true}).click();await p.locator('[data-activity-id="999"]').waitFor();
  // Mobile filters must remain available after resizing to desktop, even closed.
  await p.setViewportSize({width:1440,height:900});
  assert.ok(await p.getByLabel('Phân loại ĐRL',{exact:true}).isVisible());
  assert.ok(await p.locator('.warehouse-pagination[data-position="top"]').isVisible());
  assert.ok((await p.locator('.section-banner').boundingBox()).height>=206);
  assert.equal(await toggle.isVisible(),false);
  await p.setViewportSize({width:320,height:568});
  for(const[id,selector,minimum]of [['ingest','.ingest-textarea',35],['criteria','.criteria-item',30],['schedule','.schedule-calendar-viewport',70],['settings','#settings-appearance',70],['pathway','.pathway-studio input',35],['ml','.ml-launch .btn-primary',35],['crawler','.crawler-run',44],['account','.profile-card',50]]){
   await open(id);await above(selector,minimum);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${id} no overflow`);
   const intro=p.locator('.mobile-page-intro');await intro.locator('summary').click();assert.equal(await intro.getAttribute('open'),'');await intro.locator('summary').click();
  }
  await open('ingest');const extensionToggle=p.getByRole('button',{name:'Extension & nhập RSS / Atom',exact:true});
  assert.equal(await p.locator('.extension-connect').isVisible(),false);
  await extensionToggle.click();assert.ok(await p.locator('.extension-connect').isVisible());await extensionToggle.click();
  await p.setViewportSize({width:1440,height:900});assert.ok(await p.locator('.extension-connect').isVisible());
  await p.setViewportSize({width:320,height:568});await open('criteria');
  assert.equal(await p.getByRole('button',{name:'Nạp khung quy chế',exact:true}).isVisible(),false);
  await p.getByRole('button',{name:'Công cụ',exact:true}).click();assert.ok(await p.getByRole('button',{name:'Nạp khung quy chế',exact:true}).isVisible());
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log('PASS first activity above fold light/dark 320–1023,toolbar clearance,no overflow,filters/count/clear/search,all-section primary content,disclosures,desktop restore,no writes/errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
