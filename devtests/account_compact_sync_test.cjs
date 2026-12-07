// Read-only browser regression. All API responses are synthetic; writes blocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],writes=[];let count=0;
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false})));
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(k==='crawler/bootstrap')return r.fulfill({json:{ok:true,started:false}});if(r.request().method()!=='GET'){writes.push(k);return r.fulfill({status:403,json:{detail:'Blocked'}});}return r.fulfill({json:k==='auth/me'?{user:{id:980,username:'fixture',display_name:'Bạn kiểm thử',has_password:true}}:k==='auth/config'?{google_ready:false}:k==='dashboard'?{profile:{},stats:{n_posts:3,n_activities:3},sync_status:count===undefined?{}:{count},totals:{},progress_rows:[]}:k==='activities'?{items:[],total:0}:{}});});
 const open=async()=>{await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.account-chip').click();await p.locator('.profile-card[aria-busy="false"]').waitFor();};
 for(const n of [undefined,0,1]){count=n;await open();assert.equal(await p.locator('.sync-json-guide').getAttribute('open'),null,'never auto-expand for empty/new/loading accounts');}
 for(const theme of ['dark','light']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1280,1100,1099,768,390,320]){
   await p.setViewportSize({width,height:1000});
   const a=await p.locator('.profile-card').boundingBox(),b=await p.locator('.sync-card').boundingBox();
   const guide=p.getByTestId('sync-file-guide');
   assert.ok(await guide.locator('summary').isVisible(),'file guide stays visible even when collapsed');
   assert.equal(await guide.locator('summary').innerText(),'Cách lấy file JSON');
   const manualBox=await p.locator('.sync-manual-entry').boundingBox(),guideBox=await guide.boundingBox();
   assert.ok(guideBox.y>=manualBox.y+manualBox.height,'file guide is below manual JSON entry');
   // Two optional declaration cards + the explicitly taller JSON target have a new budget.
   if(width>=1100){assert.ok(Math.abs(a.height-b.height)<1);assert.ok(b.height<1050,`${theme}/${width} compact height ${b.height}`);}
   else assert.ok(b.y>=a.y+a.height);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
 }
 await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>document.documentElement.dataset.theme='dark');
 const compact=(await p.locator('.sync-card').boundingBox()).height;
 await p.locator('.sync-guide-quick').click();assert.notEqual(await p.locator('.sync-json-guide').getAttribute('open'),null);await p.getByRole('button',{name:'Xem video hướng dẫn lấy file JSON',exact:true}).waitFor();
 const expanded=(await p.locator('.sync-card').boundingBox()).height;assert.ok(expanded>compact);assert.ok((await p.locator('.sync-json-guide-content').boundingBox()).height>150);
 await p.locator('.sync-json-guide > summary').click();assert.equal(await p.locator('.sync-json-guide').getAttribute('open'),null);assert.ok(Math.abs((await p.locator('.sync-card').boundingBox()).height-compact)<1,'closing restores compact geometry');
 await p.locator('.account-workspace').screenshot({path:'/home/user/previews/Buddy-account-compact-sync.png'});
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log(`PASS default closed for missing/zero/existing sync, compact ${compact}px vs expanded ${expanded}px, equal desktop heights, stacked mobile, both themes320–1440, file guide visible below manual JSON+video discoverable, close restores height, no API writes/errors`);
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
