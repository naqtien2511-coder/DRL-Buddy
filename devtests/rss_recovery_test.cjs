// Read-only browser checks: API responses intercepted; POSTs forbidden.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch();try{
 const p=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
 const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
 const base=process.env.BASE_URL||'http://127.0.0.1:20241';
 const response=await p.request.get(base+'/api/v1/crawler/sources');assert.equal(response.status(),200);
 const sources=await response.json();assert.equal(sources.supported_sources.length,7);
 assert.ok(!JSON.stringify(sources.supported_sources).includes('T7gM0hv4pxdmRErl'),'removed feed stays out of automatic catalog');
 await p.addInitScript(()=>{sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');localStorage.setItem('drl_settings',JSON.stringify({theme:'light',pageAnim:false,introSound:false}));});
 await p.route('**/api/v1/**',r=>{const req=r.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
  if(req.method()!=='GET'){writes.push(req.url());return r.fulfill({status:403,json:{detail:'No fixture writes'}});}
  return r.fulfill({json:key==='auth/me'?{user:{id:999,display_name:'Fixture'}}:key==='crawler/sources'?sources:key==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:key==='activities'?{items:[{id:999,title:'Workshop fixture',label:'EVENT_CANDIDATE',scoring:{known:false},done:false}],total:1}:{items:[]}});
 });
 await p.goto(base,{waitUntil:'networkidle'});
 const help=p.locator('.sidebar-shell .tutorial-launcher-desktop');
 await help.waitFor();
 assert.ok(await help.evaluate(e=>e.previousElementSibling.tagName==='NAV'),'help follows the navigation, not the brand');
 const nav=await p.locator('.sidebar-nav-scroll').boundingBox(),button=await help.boundingBox();
 assert.ok(button.y>=nav.y+nav.height-1,'help is below nav');
 await help.click();await p.locator('.account-tutorial').waitFor();
 await p.keyboard.press('Escape');await p.locator('.account-tutorial').waitFor({state:'hidden'});
 await p.locator('[data-nav-id="crawler"]').click();await p.locator('.crawler-source').first().waitFor();
 const extra=sources.sources.filter(s=>!sources.supported_sources.some(c=>c.key===s.source_type)).length;
 assert.equal(await p.locator('.crawler-source').count(),7+extra);
 assert.ok(!sources.supported_sources.some(s=>s.key==='math_youth_rss'));
 const dir='/home/user/.cache/rss-recovery';fs.mkdirSync(dir,{recursive:true});
 for(const theme of ['light','dark'])for(const width of [1440,1024,768,390,320]){
  await p.setViewportSize({width,height:960});await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.waitForTimeout(180);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${theme}/${width}`);
  if(width>=1024){const b=await help.boundingBox();assert.ok(b&&b.y+b.height<=960,'bottom help stays in viewport');}
  if(width===1440||width===390)await p.screenshot({path:`${dir}/sources-${theme}-${width}.png`,fullPage:true});
 }
 await p.setViewportSize({width:1440,height:960});await p.locator('[data-nav-id="warehouse"]').click();
 await p.waitForTimeout(250);assert.ok(!(await p.locator('body').innerText()).includes('Lỗi máy chủ'));
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('RSS recovery/sidebar: PASS (7 sources, help opens at sidebar bottom, light/dark 320–1440, no writes or browser errors)');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
