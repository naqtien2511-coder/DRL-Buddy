const enterWorkspace=require('./enter_workspace.cjs');
// All API writes blocked; score/labels are mocked actual values, no AI/crawls.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1100},timezoneId:'Asia/Ho_Chi_Minh'});const errors=[],writes=[];
   let totals={min:12,max:18,max_score:100,n_activities:2};
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date('2026-11-30T20:00:00+07:00'));
   await p.addInitScript(theme=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:true}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}
    const json=path==='auth/me'?{user:{id:902,display_name:'Harry Cooper'}}:path==='auth/config'?{google_ready:false}:path==='dashboard'?{profile:{current_total_score:0,target_score:90},completed:[{start_time:'2026-11-30'},{start_time:'2026-11-29'}],stats:{n_activities:5,n_completed:2,n_verified:1,n_posts:24,n_criteria:5,n_completed_verified:1},totals,progress_rows:Array.from({length:5},(_,i)=>({criterion_code:`TC_${i+1}`,name:`Nhóm ${i+1}`,max_score:20,n_activities:i<2?1:0,pred_min:i<2?6:0,pred_max:i<2?9:0}))}:path==='activities'?{items:[{id:1,title:'Fixture',status:'NONE'}],total:5}:path==='criteria'?{items:[]}:path==='schedule'?{items:[]}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const meter=p.getByRole('meter',{name:'Tiến trình điểm dự kiến',exact:true});
   assert.equal(await meter.getAttribute('aria-valuenow'),'18');assert.equal(await meter.getAttribute('aria-valuemax'),'100');assert.match(await meter.getAttribute('aria-valuetext'),/12–18/);
   assert.equal(await p.locator('.hero-ring-fill').evaluate(e=>getComputedStyle(e).animationName),'buddy-score-draw');
   assert.equal(await p.locator('.forecast-progress-range').evaluate(e=>getComputedStyle(e).animationName),'buddy-score-grow');
   await p.waitForTimeout(1000);
   const read=sel=>p.locator(sel).evaluate(e=>parseFloat(getComputedStyle(e).strokeDasharray));
   assert.ok(Math.abs(await read('.hero-ring-fill')-18)<.05);assert.ok(Math.abs(await read('.hero-ring-low')-12)<.05);
   assert.equal(await p.locator('.forecast-progress-range').evaluate(e=>e.style.width),'18%');assert.equal(await p.locator('.forecast-progress-solid').evaluate(e=>e.style.width),'12%');
   assert.deepEqual(await p.locator('.dashboard-summary [data-buddy-sticker]').evaluateAll(els=>els.map(e=>e.dataset.buddySticker)),['warehouse','joined','verified','schedule']);
   assert.equal(await p.locator('.forecast-summary-card [data-buddy-sticker="forecast"]').count(),1);
   assert.equal(await p.locator('.forecast-main-icon [data-buddy-sticker="allocation"]').count(),1);
   assert.equal(await p.locator('.hero-forecast-label').evaluate(e=>getComputedStyle(e).fontSize),'16px');
   assert.equal(await p.locator('.hero-forecast-label').evaluate(e=>getComputedStyle(e).fontWeight),'700');
   for(const [key,color] of [['n_activities','#2dd4bf'],['n_completed','#38bdf8'],['n_verified','#34d399'],['n_schedule','#fbbf24']]){
    assert.equal(await p.locator(`[data-stat="${key}"]`).evaluate(e=>getComputedStyle(e).getPropertyValue('--metric-accent').trim()),color);
    if(theme==='dark')assert.equal(await p.locator(`[data-stat="${key}"] .kpi-icon`).evaluate(e=>getComputedStyle(e).getPropertyValue('--metric-ink').trim()),color);
   }

   assert.equal(await p.locator('.forecast-summary-note').innerText(),'Điểm ước tính tạm thời');
   assert.ok(!(await p.locator('.forecast-summary-card').innerText()).includes('Khoảng điểm dự kiến'),'no redundant caption');
   assert.equal(await p.locator('.hero-greeting').evaluate(e=>getComputedStyle(e).letterSpacing),'normal','greeting no longer tightly tracked');
   for(const tile of await p.locator('.mockup-kpi').all()){
    const icon=await tile.locator('.kpi-icon').evaluate(e=>{const s=getComputedStyle(e);return {w:s.width,h:s.height,r:s.borderRadius,bg:s.backgroundColor};});
    assert.equal(icon.w,'52px');assert.equal(icon.h,'52px');assert.equal(icon.r,'14px');assert.notEqual(icon.bg,'rgba(0, 0, 0, 0)');
    const arrow=tile.locator('.kpi-open-corner');
    assert.equal(await arrow.evaluate(e=>getComputedStyle(e).color),'rgb(148, 163, 184)');
    await tile.hover();assert.equal(await arrow.evaluate(e=>getComputedStyle(e).color),theme==='dark'?'rgb(94, 234, 212)':'rgb(15, 118, 110)');
    await p.mouse.move(0,0);await tile.focus();
    assert.equal(await arrow.evaluate(e=>getComputedStyle(e).color),theme==='dark'?'rgb(94, 234, 212)':'rgb(15, 118, 110)');
    await tile.evaluate(e=>e.blur());
   }
   for(const width of [1568,1440,1024,768,640,390,320]){
    await p.setViewportSize({width,height:1100});await p.evaluate(()=>scrollTo(0,0));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const selector of ['.hero-forecast-label','.forecast-summary-note','.forecast-summary-progress','.hero-forecast-hint']){
     const child=await p.locator(selector).boundingBox(),parent=await p.locator('.forecast-summary-card').boundingBox();
     assert.ok(child.x>=parent.x&&child.y>=parent.y&&child.x+child.width<=parent.x+parent.width+1&&child.y+child.height<=parent.y+parent.height+1,`${selector} inside score ${width}`);
    }
    for(const tile of await p.locator('.mockup-kpi').all())assert.ok(await tile.evaluate(e=>e.scrollWidth<=e.clientWidth+1),`unclipped metric ${width}: ${await tile.evaluate(e=>JSON.stringify({w:e.clientWidth,scroll:e.scrollWidth,text:e.innerText}))}`);
    if([1568,390].includes(width))await p.screenshot({path:`/home/user/pwtest/dashboard-stickers-${theme}-${width}.png`});
   }
   // Updated totals, including decreases, use the new true lower/upper values.
   totals={min:3,max:5,max_score:20,n_activities:1};await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.waitForTimeout(1100);
   assert.equal(await meter.getAttribute('aria-valuenow'),'5');assert.equal(await meter.getAttribute('aria-valuemax'),'20');assert.ok(Math.abs(await read('.hero-ring-fill')-25)<.05);
   totals={min:0,max:0,max_score:100,n_activities:0};await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.waitForTimeout(1000);
   assert.equal(await meter.getAttribute('aria-valuenow'),'0');assert.equal(await p.locator('.forecast-progress-range').evaluate(e=>e.style.width),'0%');assert.equal(await p.locator('.hero-ring-fill').evaluate(e=>getComputedStyle(e).opacity),'0','no decorative fake fill at zero');
   totals={min:0,max:0,max_score:null};await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.waitForTimeout(100);
   assert.equal(await meter.count(),0,'no invented cap');assert.match(await p.locator('.forecast-summary-progress').innerText(),/Chưa có mức trần/);
   await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.hero-ring-fill').evaluate(e=>getComputedStyle(e).animationName),'none');assert.equal(await p.locator('.hero-ring-low').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
   await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({...JSON.parse(localStorage.drl_settings),pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
   assert.equal(await p.locator('.hero-ring-fill').evaluate(e=>getComputedStyle(e).animationName),'none');assert.equal(await p.locator('.forecast-summary-progress').evaluate(e=>getComputedStyle(e).animationName),'none');
   // Every redesigned tile keeps its original navigation/filter behavior.
   await p.setViewportSize({width:1440,height:1100});
   for(const [key,page]of [['n_activities','warehouse'],['n_completed','warehouse'],['n_verified','warehouse'],['n_schedule','schedule']]){
    await p.locator(`[data-stat="${key}"]`).click();await p.locator(`[data-page="${page}"]`).waitFor();
    if(key==='n_verified')assert.equal(await p.getByLabel('Phân loại ĐRL',{exact:true}).inputValue(),'VERIFIED_DRL');
    if(key==='n_completed')assert.equal(await p.locator('.warehouse-done-filter').getAttribute('aria-pressed'),'true');
    await p.getByRole('button',{name:'Tổng quan',exact:true}).click();await p.locator('.dashboard-summary').waitFor();
   }
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS 5 original metric stickers,range ring+linear entry/update/decrease/zero/unknown,real aria values,motion-off/reduce,320–1568 bounds,all4 navigation/filter actions,light/dark,no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
