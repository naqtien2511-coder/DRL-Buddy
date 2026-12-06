const enterWorkspace=require('./enter_workspace.cjs');
// All writes blocked. Fixtures exercise TC5/unknown allocation, never production data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1100},timezoneId:'Asia/Ho_Chi_Minh'});const errors=[],writes=[];let variant='fifth';
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:true}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}
    const rows=Array.from({length:5},(_,i)=>({criterion_code:`TC_${i+1}`,name:`Nhóm ${i+1}`,max_score:20,pred_min:i===4&&variant==='fifth'?3:0,pred_max:i===4&&variant==='fifth'?5:0,n_activities:i===4&&variant==='fifth'?1:0}));
    if(variant==='unknown')rows.push({criterion_code:'CHƯA_RÕ',name:'Hoạt động chưa rõ tiêu chí',max_score:null,pred_min:3,pred_max:5,n_activities:1});
    const json=path==='auth/me'?{user:{id:902,display_name:'Harry Cooper'}}:path==='auth/config'?{google_ready:false}:path==='schedule'?{items:[]}:path==='dashboard'?{profile:{current_total_score:0,target_score:90},stats:{n_activities:5,n_completed:1,n_verified:0,n_completed_verified:0,n_posts:24,n_criteria:5},totals:{min:3,max:5,max_score:100,n_activities:1},completed:[{start_time:'2026-11-30'}],progress_rows:rows}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const ink=p.locator('.greeting-ink');
   assert.equal(await ink.evaluate(e=>getComputedStyle(e).animationName),'none','no duplicate CSS entrance');
   assert.equal(await p.locator('.dashboard-hero').getAttribute('data-hero-managed'),'true');
   assert.ok(Number(await p.locator('.dashboard-hero').getAttribute('data-hero-cycle'))>=1,'finite managed greeting ran');
   assert.match(await ink.evaluate(e=>getComputedStyle(e).backgroundImage),/linear-gradient/);
   await p.waitForTimeout(700);assert.equal(await ink.evaluate(e=>getComputedStyle(e).opacity),'1');
   const allocation=p.getByRole('navigation',{name:'Hoạt động theo tiêu chí'});
   assert.match(await allocation.innerText(),/Tiêu chí 5 · 1 hoạt động/);
   assert.equal(await p.locator('.forecast-sync-warning').count(),0);
   await allocation.getByRole('button',{name:'Tiêu chí 5 · 1 hoạt động',exact:true}).click();
   assert.equal(await p.evaluate(()=>document.activeElement.closest('.forecast-group')?.dataset.criterion),'TC_5');
   assert.equal(await p.locator('.forecast-group[data-criterion="TC_5"]').getAttribute('data-activity-count'),'1');
   for(const width of [1568,1440,1024,768,390,320]){
    await p.setViewportSize({width,height:1100});await p.evaluate(()=>scrollTo(0,0));
    assert.equal(await p.locator('.weekly-cartoon[data-original-drawing]').count(),2);
    assert.doesNotMatch(await p.locator('.weekly-pulse').innerText(),/🔥|🎯/);
    const type=await p.locator('.weekly-pulse').evaluate(e=>({size:getComputedStyle(e).fontSize,heading:getComputedStyle(e.querySelector('h2')).fontWeight,value:getComputedStyle(e.querySelector('strong')).fontWeight}));
    assert.deepEqual(type,{size:'14px',heading:'700',value:'700'});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
    if(width>=768){
     const centered=await p.locator('.forecast-summary-card').evaluate(e=>{const box=e.getBoundingClientRect(),first=e.firstElementChild.getBoundingClientRect(),last=e.lastElementChild.getBoundingClientRect();return Math.abs((first.top+last.bottom)/2-(box.top+box.bottom)/2);});
     assert.ok(centered<3,`score content vertically centered: ${centered}`);
    }
    if([1568,390].includes(width))await p.screenshot({path:`/home/user/pwtest/dashboard-personality-${theme}-${width}.png`});
   }
   await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await ink.evaluate(e=>getComputedStyle(e).animationName),'none');assert.equal(await ink.evaluate(e=>getComputedStyle(e).opacity),'1');
   await p.emulateMedia({reducedMotion:'no-preference'});
   await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({...JSON.parse(localStorage.drl_settings),pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
   assert.equal(await ink.evaluate(e=>getComputedStyle(e).animationName),'none');
   variant='unknown';await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));
   await allocation.getByRole('button',{name:'Chưa rõ tiêu chí · 1 hoạt động',exact:true}).waitFor();
   assert.equal(await p.locator('.forecast-sync-warning').count(),0);
   variant='mismatch';await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.locator('.forecast-sync-warning').waitFor();
   assert.match(await p.locator('.forecast-sync-warning').innerText(),/0 hoạt động, khác tổng 1/);
   await p.getByRole('button',{name:'Tải lại số liệu',exact:true}).click();
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS original cartoon SVG/no emoji,14px700 pulse,vertically centered score,gradient+finite greeting/motion-off/reduce,TC5+unknown links and actual row counts,mismatch not fabricated,light/dark320–1568,no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
