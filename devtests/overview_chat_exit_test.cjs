const enterWorkspace=require('./enter_workspace.cjs');
// All APIs mocked. No real AI/auth/crawl/data writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1000}});const errors=[],writes=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>{
    localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:true}));
    sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');
    window.exitCancels=[];window.exitFrames=[];
    const native=Element.prototype.animate;
    Element.prototype.animate=function(...args){
     const a=native.apply(this,args),node=this;
     if(node.matches('.buddy-chat-panel')){
      const cancel=a.cancel.bind(a);a.cancel=()=>{window.exitCancels.push({connected:node.isConnected,opacity:getComputedStyle(node).opacity});return cancel();};
      const frame=()=>{if(!node.isConnected)return;window.exitFrames.push({opacity:Number(getComputedStyle(node).opacity),width:parseFloat(getComputedStyle(node).width)});requestAnimationFrame(frame);};
      requestAnimationFrame(frame);
     }
     return a;
    };
   },theme);
   let totals={min:0,max:0,max_score:100};
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked write'}});}
    const json=path==='auth/me'?{user:{id:902,display_name:'Harry Cooper',username:'fixture'}}:path==='auth/config'?{google_ready:false}:path==='chat/config'?{ready:true,managed_by:'server'}:path==='dashboard'?{profile:{},stats:{n_activities:5,n_posts:24,n_verified:0,n_completed:0,n_criteria:5,n_schedule:0},totals,progress_rows:[]}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   for(const width of [1568,1440,1280,1024,768,640,390,320]){
    await p.setViewportSize({width,height:1000});await p.evaluate(()=>scrollTo(0,0));
    assert.equal(await p.locator('.dashboard-hero .hero-forecast').count(),0,'hero contains no score');
    const forecast=await p.locator('.forecast-summary-card').boundingBox(),six=await p.locator('.dashboard-summary').boundingBox(),hero=await p.locator('.dashboard-hero').boundingBox();
    assert.ok(forecast.y>=hero.y+hero.height,'all figures grouped below hero');
    if(width>=768){assert.ok(forecast.x+forecast.width<=six.x,'score is first left column');assert.ok(Math.abs(forecast.y-six.y)<1);}
    else assert.ok(forecast.y+forecast.height<=six.y,'mobile score first, then six tiles');
    assert.equal(await p.locator('.hero-forecast-value > span').innerText(),'/ 100 điểm');
    assert.equal(await p.locator('.mockup-kpi').count(),4);
    for(const value of await p.locator('.kpi-label').evaluateAll(els=>els.map(e=>{const s=getComputedStyle(e);return [s.fontSize,s.fontWeight,s.color];})))assert.deepEqual(value,['14px','700',theme==='light'?'rgb(30, 41, 59)':'rgb(226, 232, 240)']);
    const overlap=await p.locator('.dashboard-hero').evaluate(e=>{const a=e.querySelector('.hero-copy').getBoundingClientRect(),b=e.querySelector('.interactive-buddy').getBoundingClientRect();return Math.min(a.right,b.right)>Math.max(a.left,b.left)+2&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+2;});
    assert.equal(overlap,false,`hero copy never intersects whale at ${width}`);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${width}`);
    for(const tile of await p.locator('.mockup-kpi').all())assert.ok(await tile.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'unclipped metric');
    if([1568,390,320].includes(width))await p.screenshot({path:`/home/user/pwtest/overview-chat-${theme}-${width}.png`});
   }
   // Scores remain the actual estimate, including ranges and unknown cap.
   totals={min:12,max:18,max_score:80};await p.evaluate(()=>window.dispatchEvent(new Event('activities:changed')));
   await p.waitForFunction(()=>document.querySelector('.hero-forecast-value strong')?.textContent==='12–18');
   assert.equal(await p.locator('.hero-forecast-value > span').innerText(),'/ 80 điểm');
   for(const width of [1440,390]){
    await p.setViewportSize({width,height:900});
    const launch=p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true});
    for(const mode of ['early','settled','resize']){
     await launch.click();
     if(mode==='settled')await p.waitForTimeout(260);
     if(mode==='resize'){await p.waitForTimeout(260);await p.getByRole('button',{name:/^(Mở rộng|Thu gọn) khung chat$/}).click();await p.waitForTimeout(50);}
     await p.evaluate(()=>{window.exitFrames=[];window.exitCancels=[];});
     await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
     // Repeated Escape/close must not create competing exit players.
     await p.keyboard.press('Escape');
     await p.locator('.buddy-chat-panel').waitFor({state:'detached'});await p.waitForTimeout(30);
     const {frames,cancels}=await p.evaluate(()=>({frames:exitFrames,cancels:exitCancels}));
     assert.equal(cancels.length,1,'one exit player');assert.equal(cancels[0].connected,false,'filled exit cancelled only after removal');
     for(let i=1;i<frames.length;i++){assert.ok(frames[i].opacity<=frames[i-1].opacity+.015,'opacity never flashes back');assert.ok(Math.abs(frames[i].width-frames[0].width)<2,'no closing resize jump');}
     assert.equal(await launch.evaluate(e=>e===document.activeElement),true,'focus restored');
    }
    // Disable either motion source: immediate close and no orphaned players.
    for(const motion of ['reduce','off']){
     if(motion==='reduce')await p.emulateMedia({reducedMotion:'reduce'});
     else {await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({...JSON.parse(localStorage.drl_settings),pageAnim:false}));dispatchEvent(new Event('settings:changed'));});}
     await launch.click();await p.getByRole('button',{name:'Đóng chat',exact:true}).click();assert.equal(await p.locator('.buddy-chat-panel').count(),0);
    }
    await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({...JSON.parse(localStorage.drl_settings),pageAnim:true}));dispatchEvent(new Event('settings:changed'));});
   }
   assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS score relocated/actual range+cap,5-card overview,14px700 labels,hero whale clearance320–1568,unclipped tiles,exit monotonic/early/resize/double-close,cancel after unmount,focus,motion-off+reduce,light/dark,no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
