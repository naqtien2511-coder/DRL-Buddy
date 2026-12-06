// Actual route shell geometry, synthetic APIs, no live writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const browser=await chromium.launch();try{
 const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{
  const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){writes.push(key);return r.fulfill({status:403,json:{detail:'Synthetic test blocks mutations'}});}
  const json=key==='auth/me'?{user:{id:902,username:'fixture',display_name:'Bạn và Sóng'}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{student_id:'00000002',semester:'HK1_2026_2027',target_score:90},sync_status:{count:1},stats:{},totals:{},progress_rows:[]}:key==='activities'?{items:[{id:1,title:'Hoạt động minh họa',label:'POTENTIAL_DRL'}],total:1}:key==='crawler/sources'?{sources:[],stats:{n_posts:1}}:key==='criteria'?{items:[]}:key==='schedule'?{items:[]}:key.startsWith('schedule/')?{html:'<div class="fixture-calendar">Lịch thử nghiệm</div>'}:{};
  return r.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
 const ids=['dashboard','crawler','ingest','warehouse','schedule','pathway','criteria','ml','settings','account'];
 async function go(id,width){
  if(width<1024){await p.locator('[data-mobile-nav="more"]').click();await p.locator(`[data-mobile-menu="${id}"]`).click();}
  else if(id==='account')await p.locator('.account-chip').click();
  else await p.locator(`[data-nav-id="${id}"]`).click();
  await p.locator(`[data-page="${id}"]`).waitFor();
  const banner=p.locator(id==='dashboard'?'.dashboard-hero':'.section-banner');await banner.waitFor();
  await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
  // Wait for layout/fonts, not a fabricated offset or a fixed position overlay.
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  return banner;
 }
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1568,1440,1280,1122,1024,1023,768,390,320]){
   await p.setViewportSize({width,height:1000});const measurements={};
   for(const id of ids){
    const banner=await go(id,width),expected=width>=1024?92:68;
    const shell=await p.locator('[data-workspace-content]').evaluate(e=>({padding:parseFloat(getComputedStyle(e).paddingTop),top:e.getBoundingClientRect().top}));
    const box=await banner.boundingBox();measurements[id]=box.y;
    assert.equal(shell.padding,expected,`${theme}/${width}/${id} one shared shell padding`);
    assert.ok(Math.abs(box.y-expected)<.6,`${theme}/${width}/${id} banner top ${box.y}, expected ${expected}`);
    const toolbar=await p.locator('.account-toolbar').boundingBox();assert.ok(box.y>=toolbar.y+toolbar.height,`${id} clears toolbar`);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width}/${id} no overflow`);
    assert.equal(await p.locator('.buddy-toast').count(),0,'no error toast from fixture');
    // Full viewport shots, not cropped banners: show the actual requested top gap.
    if(theme==='dark'&&width===1440&&['dashboard','crawler','ingest','schedule'].includes(id))await p.screenshot({path:`/home/user/previews/Buddy-top-inset-${id}.png`});
   }
   assert.ok(Math.max(...Object.values(measurements))-Math.min(...Object.values(measurements))<.6,`${theme}/${width} all ten banner tops agree`);
  }
 }
 // App animation enabled: compare final geometry after the existing entrance settles.
 await p.emulateMedia({reducedMotion:'no-preference'});await p.setViewportSize({width:1440,height:1000});
 await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true}));dispatchEvent(new Event('settings:changed'));});
 for(const id of ['dashboard','crawler','ingest','warehouse','account']){
  const banner=await go(id,1440);await p.waitForTimeout(500);assert.ok(Math.abs((await banner.boundingBox()).y-92)<.6,`${id} stable after entrance`);
 }
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('PASS identical top inset for all10 pages: desktop92px/mobile68px, light/dark320–1568 incl1023/1024 breakpoint, actual full-viewport banner coordinates and toolbar clearance, no overflow/errors/writes, settled motion stable');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
