const enterWorkspace=require('./enter_workspace.cjs');
// Line/count/help/dismiss regression. All writes mocked, no real crawler is run.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['dark','light']){
   const p=await b.newPage({viewport:{width:1568,height:950},reducedMotion:'reduce'});
   let stage=0,starts=0,holdNext=false,held=null;const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
   const inventory=()=>({n_posts:stage===0?1:stage===4?2:4,n_activities:stage===0?0:stage===4?1:3,n_verified:0,n_completed:0,n_schedule:0,n_criteria:5});
   const current=()=>({id:'polish',state:stage===6?'done':'running',started_at:Date.now()/1000,completed:stage,total:6,n_records:stage?8:0,inventory:inventory(),sources:[],result:{saved:{n_posts:stage===6?3:stage===4?1:0,n_activities:stage===6?3:stage===4?1:0},status:[]}});
   await p.addInitScript(t=>{localStorage.setItem('drl_settings',JSON.stringify({theme:t}));},theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];let data;
    if(r.request().method()!=='GET'){
     writes.push(path);
     if(path==='crawler/bootstrap'){starts++;return r.fulfill({json:{state:'running',job:current()}});}
     return r.fulfill({status:403,json:{detail:'Unexpected write blocked'}});
    }
    if(path==='auth/me')data={user:null};
    if(path==='schedule')data={items:[]};
    if(path==='auth/config')data={google_ready:false};
    if(path==='dashboard'){
     data={profile:{},stats:stage===6?{n_posts:0,n_activities:0}:inventory(),totals:{},progress_rows:[]};
     if(holdNext){holdNext=false;const older=data;held=()=>r.fulfill({json:older});return;}
    }
    if(path==='activities')data={items:stage?[{id:900,title:'Hoạt động kiểm thử',label:'POTENTIAL_DRL',status:'NONE'}]:[],total:stage===6?3:stage?1:0};
    if(path==='crawler/jobs/polish')data=current();
    return data!==undefined?r.fulfill({json:data}):r.continue();
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const notice=p.getByRole('region',{name:'Tự tìm hoạt động đầu tiên'});
   await notice.getByText('Buddy đang tìm hoạt động đầu tiên cho bạn',{exact:true}).waitFor();
   const value=key=>p.locator(`[data-stat="${key}"] .summary-value`);
   const waitValue=async(key,n)=>{await p.waitForFunction(([key,n])=>document.querySelector(`[data-stat="${key}"] .summary-value`)?.textContent===String(n),[key,n]);};
   const ambient=async()=>{
    assert.equal(await p.locator('.dashboard-flow').evaluate(e=>getComputedStyle(e,'::before').content),'none','no content-relative hard gradient edge');
    assert.equal(await p.locator('.dashboard-backdrop').evaluate(e=>getComputedStyle(e,'::after').top),'0px','atmosphere anchored to viewport top');
   };
   for(const width of [320,390,768,1024,1366,1568]){
    await p.setViewportSize({width,height:950});await p.waitForTimeout(100);
    const n=await notice.boundingBox(),hero=await p.locator('.dashboard-hero').boundingBox(),summary=await p.locator('.dashboard-overview-grid').boundingBox();
    assert.ok(Math.abs(n.x-hero.x)<1&&Math.abs(n.width-hero.width)<1,`shared hero edges ${width}: ${JSON.stringify({n,hero})}`);
    assert.ok(Math.abs(n.x-summary.x)<1&&Math.abs(n.width-summary.width)<1,`shared summary edges ${width}`);
   }
   await p.setViewportSize({width:1568,height:950});
   await ambient();assert.equal(await notice.getByRole('button',{name:'Đóng thông báo thu thập'}).count(),0,'do not dismiss a running scan');
   stage=4;await waitValue('n_posts',2);await waitValue('n_activities',1);
   assert.doesNotMatch(await notice.innerText(),/qua bộ lọc|chưa phải số đã lưu/);
   assert.match(await notice.innerText(),/Đã lưu 1 bài đăng và tìm được 1 hoạt động/);
   assert.match(await p.locator('[data-stat="n_posts"]').innerText(),/bài đăng/);
   const bar=await notice.locator('progress').boundingBox(),action=await notice.locator('.collection-notice-actions button').first().boundingBox();
   assert.ok(action.x>=bar.x+bar.width+18,'desktop action beside source progress with clear gap');
   assert.equal(await notice.locator('progress').getAttribute('value'),'4');
   assert.equal(await notice.locator('progress').evaluate(e=>getComputedStyle(e).appearance),'none');
   const help=p.getByRole('button',{name:'Mở hướng dẫn bắt đầu',exact:true});
   const style=await help.evaluate(e=>({border:getComputedStyle(e).borderTopWidth,color:getComputedStyle(e).color,height:e.getBoundingClientRect().height}));
   assert.equal(style.border,'1px');assert.ok(style.height>=44);assert.ok(['rgb(153, 246, 228)','rgb(15, 118, 110)'].includes(style.color));
   await p.screenshot({path:`/home/user/pwtest/collection-polish-running-${theme}.png`});
   // An older slow refresh must not overwrite the final 6/6 snapshot.
   holdNext=true;
   const olderRequest=p.waitForRequest('**/api/v1/dashboard');
   await p.evaluate(()=>window.dispatchEvent(new Event('activities:changed')));await olderRequest;await p.waitForTimeout(40);assert.ok(held);
   stage=6;await notice.getByText('Kho hoạt động đã sẵn sàng',{exact:true}).waitFor();
   await waitValue('n_posts',4);await waitValue('n_activities',3);
   await held();await p.waitForTimeout(100);assert.equal(await value('n_activities').innerText(),'3','stale response ignored');
   assert.match(await notice.innerText(),/Đã thêm 3 hoạt động mới \(4 bài đăng trong kho\)\./);
   assert.equal(await notice.locator('progress').count(),0,'completed progress removed');
   assert.ok((await notice.boundingBox()).height<=82,'compact horizontal success bar');
   await ambient();await p.screenshot({path:`/home/user/pwtest/collection-polish-ready-${theme}.png`});
   const before=await p.locator('.dashboard-hero').boundingBox();
   const close=notice.getByRole('button',{name:'Đóng thông báo thu thập',exact:true});
   const box=await close.boundingBox();assert.ok(box.width>=44&&box.height>=44);
   await close.focus();await p.keyboard.press('Enter');assert.equal(await notice.count(),0);
   const after=await p.locator('.dashboard-hero').boundingBox();assert.ok(after.y<before.y-60);await ambient();
   assert.equal(await value('n_posts').innerText(),'4');assert.equal(starts,1);
   await help.click();await p.locator('.account-tutorial').waitFor();await p.keyboard.press('Escape');
   assert.equal(await p.locator('.account-tutorial').count(),0);
   await p.setViewportSize({width:320,height:568});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   // An ordinary authoritative refresh may legitimately decrease (e.g. deletion).
   await p.evaluate(()=>window.dispatchEvent(new Event('activities:changed')));
   await waitValue('n_posts',0);await waitValue('n_activities',0);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,['crawler/bootstrap']);await p.close();
  }
  console.log('PASS viewport-anchored atmosphere/no seam,styled progress,4/6 live inventory vs 8 kept,6/6 exact totals,Home close+hero reclaim,teal bordered help+opt-in tutorial,light/dark+mobile,no unintended writes/errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
