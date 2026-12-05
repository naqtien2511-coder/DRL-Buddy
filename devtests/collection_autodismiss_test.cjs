const enterWorkspace=require('./enter_workspace.cjs');
// Timer lifecycle with synthetic jobs only. No crawler or API mutations.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [mode,theme,motion] of [['success','dark',true],['success','light',false],['empty','dark',false],['partial','dark',true],['error','dark',true],['refresh-failed','dark',true],['running','dark',true]]){
   const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:motion?'no-preference':'reduce'});const errors=[],writes=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+1000));
   await p.addInitScript(({theme,motion})=>{sessionStorage.setItem('drl_crawl_job','timer-fixture');localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:motion}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},{theme,motion});
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked'}});}
    const job={id:'timer-fixture',state:mode==='running'?'running':mode==='error'?'error':'done',completed:mode==='running'?4:6,total:6,sources:[{state:mode==='partial'?'error':'done'}],inventory:{n_activities:mode==='empty'?0:2,n_posts:4},result:{saved:{n_activities:2,n_posts:4}}};
    if(path==='activities'&&mode==='refresh-failed')return r.fulfill({status:500,json:{detail:'Fixture inventory failure'}});
    const json=path==='crawler/jobs/timer-fixture'?job:path==='activities'?{items:mode==='empty'?[]:[{id:1,title:'Fixture',status:'NONE'}],total:mode==='empty'?0:2}:path==='dashboard'?{profile:{},stats:{n_activities:2},totals:{},progress_rows:[]}:path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='schedule'?{items:[]}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const notice=p.locator('.collection-notice');await notice.waitFor();
   await p.mouse.move(0,0);
   if(mode==='success'||mode==='empty'){
    const before=await p.locator('.dashboard-hero').boundingBox();
    if(mode==='success'&&theme==='dark'){
     // Leaving the two notice-bearing pages must cancel the old timer.
     await p.getByRole('button',{name:'Thời khóa biểu',exact:true}).click();
     assert.equal(await notice.count(),0);await p.clock.runFor(6000);
     await p.getByRole('button',{name:'Tổng quan',exact:true}).click();await notice.waitFor();
     const link=notice.getByRole('button',{name:'Xem chi tiết thu thập',exact:true});
     await link.focus();await p.clock.runFor(6000);assert.equal(await notice.count(),1,'keyboard interaction postpones hide');
     await link.evaluate(e=>e.blur());await notice.hover();await p.clock.runFor(1000);assert.equal(await notice.count(),1,'hover postpones hide');
     await p.mouse.move(0,0);await p.clock.runFor(2750);
     assert.ok(Math.abs(Number(await notice.locator('.collection-dismiss-track').getAttribute('aria-valuenow'))-2750)<=50,'bar and timer resume together');
     await p.clock.runFor(2749);assert.equal(await notice.count(),1);await p.clock.runFor(1);await p.clock.runFor(400);
    }else{
     await p.clock.runFor(2750);assert.ok(Math.abs(Number(await notice.locator('.collection-dismiss-track').getAttribute('aria-valuenow'))-2750)<=50,'bar is half filled halfway');
     await p.clock.runFor(2749);assert.equal(await notice.count(),1,'not before 5.5 seconds');
     await p.clock.runFor(1);await p.clock.runFor(400);
    }
    await p.waitForTimeout(400);assert.equal(await notice.count(),0,`clean completion disappears: ${mode}/${theme} ${await notice.evaluateAll(es=>es.map(e=>({hover:e.matches(':hover'),focus:e.contains(document.activeElement),animations:e.getAnimations().map(a=>({state:a.playState,time:a.currentTime}))})))}`);
    const after=await p.locator('.dashboard-hero').boundingBox();assert.ok(after.y<before.y-40,'actual layout space reclaimed');
    await p.clock.runFor(7000);assert.equal(await notice.count(),0,'no reappearance or repeated collection');
    assert.equal(await p.locator('[data-stat="n_activities"] .summary-value').innerText(),mode==='empty'?'0':'2');
   }else{
    await p.clock.runFor(6500);await p.waitForTimeout(50);assert.equal(await notice.count(),1,`${mode} stays visible`);assert.equal(await notice.locator('.collection-dismiss-track').count(),0,'no misleading countdown on errors/running');
    if(mode==='running')assert.equal(await notice.locator('.collection-notice-copy p').evaluate(e=>getComputedStyle(e).color),'rgb(148, 163, 184)');
   }
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS 5.5s clean completion/empty dismissal,animated+reduced layout reclaim,hover+keyboard postponement,unmount timer cleanup,no repetition,no lost counts,running/partial/error/inventory-failure retained,dark caption,no API writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
