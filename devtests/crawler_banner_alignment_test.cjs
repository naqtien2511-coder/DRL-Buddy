// Compare both real banner layouts with synthetic APIs; never writes live data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET'){writes.push(key);return r.fulfill({json:{skipped:true}});}
  return r.fulfill({json:key==='auth/me'?{user:{id:902,username:'fixture',display_name:'Bạn và Sóng'}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:key==='activities'?{items:[],total:0}:key==='crawler/status'?{sources:[],stats:{}}:{}});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
 const measure=()=>p.locator('.section-banner').evaluate(e=>{const outer=e.getBoundingClientRect(),rect=s=>{const r=e.querySelector(s).getBoundingClientRect();return {top:r.top-outer.top,left:r.left-outer.left,height:r.height,width:r.width};};return {height:outer.height,padding:getComputedStyle(e).paddingTop,eyebrow:rect('.banner-eyebrow'),title:rect('.banner-title-row'),description:rect('.page-subtitle'),art:rect('.ui-hero-whale')};});
 for(const theme of ['dark','light']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1568,1440,1280,1122,1024,768,390,320]){
   await p.setViewportSize({width,height:1000});const frames={};
   for(const id of ['ingest','crawler']){
    if(width<1024){await p.locator('[data-mobile-nav="more"]').click();await p.locator(`[data-mobile-menu="${id}"]`).click();}else await p.locator(`[data-nav-id="${id}"]`).click();await p.locator(`.banner-${id}`).waitFor();await p.evaluate(()=>scrollTo(0,0));frames[id]=await measure();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width}/${id} no overflow`);
    if(width>=1024)assert.ok(frames[id].description.top+frames[id].description.height<frames[id].height,`${id} no clipping`);
    if(width===1440)await p.locator('.section-banner').screenshot({path:`/home/user/previews/Buddy-${id}-banner-${theme}.png`});
   }
   if(width>=1024){
    assert.ok(Math.abs(frames.crawler.eyebrow.top-frames.ingest.eyebrow.top)<1,`${theme}/${width} same eyebrow inset ${JSON.stringify(frames)}`);
    assert.ok(Math.abs(frames.crawler.title.top-frames.ingest.title.top)<1,`${theme}/${width} same title baseline`);
    if(width>=1280)assert.ok(Math.abs(frames.crawler.height-frames.ingest.height)<1,`${theme}/${width} same banner height`);
   }
  }
 }
 assert.ok(writes.every(key=>key==='crawler/bootstrap'));assert.deepEqual(errors,[]);console.log('PASS crawler aligns with OSA eyebrow/title/top padding and desktop frame height, both themes320–1568, no clipped copy/overflow/errors, no real writes');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
