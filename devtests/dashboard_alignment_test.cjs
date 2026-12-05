const enterWorkspace=require('./enter_workspace.cjs');
// Fixtures only. No user data changes, AI, authentication or crawls.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const errors=[],writes=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked write'}});}
    const json=path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='schedule'?{items:[]}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:path==='dashboard'?{profile:{},stats:{n_activities:5,n_posts:24,n_completed:0,n_criteria:5},completed:[],totals:{min:0,max:0,max_score:100,n_activities:0},progress_rows:Array.from({length:5},(_,i)=>({criterion_code:`TC_${i+1}`,name:i===0?'Trách nhiệm chấp hành pháp luật và nội quy của nhà trường':`Diễn giải kiểm thử tiêu chí ${i+1}`,max_score:20,pred_min:0,pred_max:0,n_activities:0}))}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   await p.getByRole('button',{name:'Xem thêm: Chấp hành nội quy',exact:true}).click();
   for(let i=1;i<5;i++)await p.locator('.forecast-group').nth(i).locator('.forecast-detail-hint').click();
   const group=p.locator('.forecast-group').first();
   for(const width of [1440,1024,768,390,320]){
    await p.setViewportSize({width,height:1000});await group.scrollIntoViewIfNeeded();
    const selectors=['.forecast-group-name','.forecast-meter','.forecast-row-detail p:first-child','.forecast-row-detail p:last-child','.forecast-row-caption'];
    for(const card of await p.locator('.forecast-group').all()){
     const x=[];for(const sel of selectors)x.push((await card.locator(sel).boundingBox()).x);
     assert.ok(Math.max(...x)-Math.min(...x)<1,`one text axis at ${theme}/${width}/${await card.getAttribute('data-criterion')}: ${JSON.stringify(x)}`);
    }
    assert.equal(await group.locator('.forecast-group-icon').evaluate(e=>e.getBoundingClientRect().width),36);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no overflow');
    for(const paragraph of await group.locator('.forecast-row-detail p').all())assert.ok(await paragraph.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'readable unclipped detail');
    assert.equal(await p.locator('.weekly-cartoon-fire').getAttribute('data-design'),'buddy-tide-flame-v2');
    assert.equal(await p.locator('.weekly-cartoon-goal').getAttribute('data-design'),'buddy-star-chart-v2');
    if(width===1440||width===390)await p.screenshot({path:`/home/user/pwtest/dashboard-alignment-${theme}-${width}.png`});
   }
   await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,0));
   if(theme==='light'){
    const gradient=await p.locator('.greeting-ink').evaluate(e=>getComputedStyle(e).backgroundImage);
    assert.match(gradient,/36, 94, 103/);assert.doesNotMatch(gradient,/109, 40, 217|29, 78, 216/,'no previous saturated blue/violet');
   }
   await p.screenshot({path:`/home/user/pwtest/dashboard-original-art-${theme}.png`});
   const before=await p.locator('.dashboard-stat-heading').boundingBox();
   await p.getByRole('button',{name:'Ẩn thông báo chế độ khách',exact:true}).click();
   assert.equal(await p.locator('.dashboard-guest-note').count(),0);
   const after=await p.locator('.dashboard-stat-heading').boundingBox();assert.ok(after.y<before.y-40,'dismiss actually reclaims space');
   assert.equal(await p.locator('.dashboard-stat-heading h2').evaluate(e=>e===document.activeElement),true);
   await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.equal(await p.locator('.dashboard-guest-note').count(),0,'tab-scoped preference survives reload');
   assert.ok(await p.locator('.account-chip').isVisible(),'account navigation remains');
   // Storage errors do not block the notice or its local dismissal.
   await p.evaluate(()=>sessionStorage.removeItem('drl_guest_note_dismissed_v1'));
   await p.addInitScript(()=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;Storage.prototype.getItem=function(k){if(k==='drl_guest_note_dismissed_v1')throw new Error('Fixture storage disabled');return get.call(this,k);};Storage.prototype.setItem=function(k,v){if(k==='drl_guest_note_dismissed_v1')throw new Error('Fixture storage disabled');return set.call(this,k,v);};});
   await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);await p.getByRole('button',{name:'Ẩn thông báo chế độ khách',exact:true}).click();assert.equal(await p.locator('.dashboard-guest-note').count(),0);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS single title/meter/detail/footer text axis,36px+12px grid,original tide-flame/star-chart,muted light gradient,guest dismiss/reclaim/focus/session+storage fallback,light/dark320–1440,no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
