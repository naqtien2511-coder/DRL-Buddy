const enterWorkspace=require('./enter_workspace.cjs');
// Synthetic scan only: all data/auth/crawler writes blocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1100},timezoneId:'Asia/Ho_Chi_Minh'});const errors=[],writes=[];let completed=4;
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date('2026-11-30T20:00:00+07:00'));
   await p.addInitScript(theme=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:true}));sessionStorage.setItem('drl_crawl_job','scan-hover');sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}
    const job={id:'scan-hover',state:completed===6?'done':'running',completed,total:6,sources:[],inventory:{n_posts:8,n_activities:1},result:{saved:{n_posts:8,n_activities:1}}};
    const json=path==='crawler/jobs/scan-hover'?job:path==='auth/me'?{user:{id:902,display_name:'Harry Cooper'}}:path==='auth/config'?{google_ready:false}:path==='schedule'?{items:[]}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:1}:path==='dashboard'?{profile:{current_total_score:0,target_score:90},completed:[],stats:{n_activities:1,n_posts:8,n_completed:0,n_verified:0},totals:{min:3,max:5,max_score:120,n_activities:0},progress_rows:[{criterion_code:'TC_1',name:'Fixture criterion',max_score:20,pred_min:0,pred_max:0,n_activities:0}]}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const notice=p.locator('.collection-notice'),progress=notice.getByRole('progressbar',{name:'Tiến độ tự thu thập',exact:true});
   assert.equal(await progress.getAttribute('value'),'4');assert.equal(await progress.getAttribute('max'),'6');
   assert.equal(await notice.locator('[data-original-drawing="buddy-source-scanner"]').count(),1);
   assert.equal(await notice.locator('.collection-progress-caption strong').innerText(),'4/6 nguồn');
   assert.match(await notice.innerText(),/Đã lưu 8 bài đăng và tìm được 1 hoạt động/);
   assert.equal(await notice.locator('.collection-dismiss-track').count(),0,'running progress never becomes a countdown');
   for(const width of [1568,1440,1024,768,640,390,320]){
    await p.setViewportSize({width,height:1100});await p.evaluate(()=>scrollTo(0,0));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${width}`);
    assert.equal(await p.locator('.hero-greeting').evaluate(e=>getComputedStyle(e).fontSize),width>=768?'32px':'30px');
    for(const sel of ['.collection-notice-copy','.collection-progress','.collection-notice-actions']){
     const box=await notice.locator(sel).boundingBox(),outer=await notice.boundingBox();
     assert.ok(box.x>=outer.x&&box.x+box.width<=outer.x+outer.width+1&&box.y+box.height<=outer.y+outer.height+1,`${sel} inside at ${width}`);
    }
    const bar=await progress.boundingBox(),action=await notice.getByRole('button',{name:'Xem tiến độ chi tiết',exact:true}).boundingBox();
    if(width>=768)assert.ok(action.x>=bar.x+bar.width+18,'desktop rail + side action');
    else assert.ok(action.y>=bar.y+bar.height+11,'mobile stacked action with breathing room');
    if([1568,390].includes(width))await p.screenshot({path:`/home/user/pwtest/dashboard-scan-hover-${theme}-${width}.png`});
   }
   await p.setViewportSize({width:1568,height:1100});
   const link=p.locator('.dashboard-progress-link'),forecast=p.locator('.hero-forecast');
   const transform=locator=>locator.evaluate(e=>getComputedStyle(e).transform);
   for(const [actor,arrow] of [[link,link.locator('.buddy-action-arrow')],[forecast,forecast.locator('.buddy-action-arrow')],[notice.getByRole('button',{name:'Xem tiến độ chi tiết',exact:true}),notice.locator('.collection-notice-actions button svg')]]){
    const before=await actor.boundingBox();await actor.hover();await p.waitForTimeout(260);
    assert.notEqual(await transform(arrow),'none','hover moves arrow');
    const after=await actor.boundingBox();assert.ok(Math.abs(before.width-after.width)<1&&Math.abs(before.height-after.height)<1,'no hover layout jump');
    if(await actor.locator('.buddy-action-label').count())assert.match(await actor.locator('.buddy-action-label').evaluate(e=>getComputedStyle(e,'::after').transitionDuration),/^0\.2s/,'underline animates too');
    await p.mouse.move(0,0);await p.keyboard.press('Tab');await actor.focus();await p.waitForTimeout(260);assert.notEqual(await transform(arrow),'none','keyboard focus also moves arrow');await actor.evaluate(e=>e.blur());
   }
   await p.emulateMedia({reducedMotion:'reduce'});await link.hover();assert.equal(await transform(link.locator('.buddy-action-arrow')),'none');assert.equal(await link.locator('.buddy-action-label').evaluate(e=>getComputedStyle(e,'::after').transitionDuration),'0s');
   await link.click();await p.waitForTimeout(50);assert.ok(await p.evaluate(()=>scrollY>50),'progress link still navigates');
   await p.evaluate(()=>scrollTo(0,0));await forecast.click();await p.waitForTimeout(50);assert.ok(await p.evaluate(()=>scrollY>50),'forecast detail link still navigates');
   await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({...JSON.parse(localStorage.drl_settings),pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
   await link.hover();assert.equal(await transform(link.locator('.buddy-action-arrow')),'none','app motion off respected');
   // Real source update, zero, and completion retain their existing semantics.
   completed=0;await p.waitForFunction(()=>document.querySelector('.collection-notice progress')?.value===0);assert.equal(await notice.locator('.collection-progress-caption strong').innerText(),'0/6 nguồn');
   completed=6;await p.locator('.collection-notice.is-ready').waitFor();assert.equal(await notice.locator('.collection-swimmer,progress').count(),0);assert.equal(await notice.locator('.collection-dismiss-track').count(),1);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS active scan redesign,original scanner,truthful4/6+zero+completion,desktop rail/mobile stack,32/30px evening greeting,animated underline+arrows on hover/focus,no reflow,off/reduce,retained anchor actions,320–1568 light/dark,no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
