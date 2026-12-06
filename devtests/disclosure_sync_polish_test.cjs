// Real rendered disclosures, sync feedback and cross-page tour; all APIs synthetic.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],writes=[];let releaseSync,markSyncReady;const syncReady=new Promise(r=>{markSyncReady=r;});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true,introSound:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){writes.push(key);if(key==='sync')return new Promise(resolve=>{releaseSync=async()=>{await r.fulfill({json:{ok:true,result:{student_id:'FIXTURE',semester:'HK1',n_progress:1,n_timetable:1}}});resolve();};markSyncReady();});return r.fulfill({status:403,json:{detail:'Blocked synthetic write'}});}
  const item={id:1,title:'Workshop minh họa',label:'POTENTIAL_DRL',status:'NONE'};
  return r.fulfill({json:key==='auth/me'?{user:{id:901,username:'fixture',display_name:'Bạn thử nghiệm',has_password:true}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{student_id:'FIXTURE',semester:'HK1',target_score:90},stats:{n_activities:1},totals:{},progress_rows:[],sync_status:{count:1},score_type_labels:{SELF_DECLARED:'Tự khai'}}:key==='activities'?{items:[item],total:1}:key==='schedule'?{items:[]}:key==='crawler/sources'?{sources:[],supported_sources:[{key:'math_youth_rss',name:'Toán - Tin RSS',url:'https://rss.app/feeds/T7gM0hv4pxdmRErl.xml'}],stats:{n_posts:1}}:{}});
 });
 const go=async id=>{if((p.viewportSize().width)<1024){await p.locator('[data-mobile-nav="more"]').click();await p.locator(`[data-mobile-menu="${id}"]`).click();}else if(id==='account')await p.locator('.account-chip').click();else await p.locator(`[data-nav-id="${id}"]`).click();await p.locator(`[data-page="${id}"]`).waitFor();};
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await go('pathway');
 for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.setViewportSize({width,height:1000});
  const details=p.locator('.effort-help');await details.evaluate(e=>e.open=false);await details.locator('summary').click();await p.waitForTimeout(250);
  const box=await details.boundingBox(),last=await p.locator('.effort-help-content p').last().boundingBox();assert.ok(box.y+box.height-last.y-last.height>=14,'text clears bottom border');
  assert.ok(await details.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'no clipped help text');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width} no overflow`);
 }
 await p.setViewportSize({width:1440,height:1000});await p.getByLabel('Ngân sách công sức',{exact:true}).fill('25');assert.match(await p.locator('.effort-help-content p').last().innerText(),/25/);
 await go('account');const icon=p.locator('.sync-upload-icon');await p.locator('.profile-card[aria-busy="false"]').waitFor();
 assert.equal(await icon.evaluate(e=>getComputedStyle(e).animationName),'sync-cloud-float');
 const off=async value=>p.evaluate(v=>{const s=JSON.parse(localStorage.getItem('drl_settings'));s.pageAnim=v;localStorage.setItem('drl_settings',JSON.stringify(s));dispatchEvent(new Event('settings:changed'));},value);
 await off(false);await p.waitForFunction(()=>document.querySelector('[data-buddy-motion="off"]'));assert.equal(await icon.evaluate(e=>getComputedStyle(e).animationName),'none');await off(true);
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await icon.evaluate(e=>getComputedStyle(e).animationName),'none');await p.emulateMedia({reducedMotion:'no-preference'});
 await p.locator('.sync-dropzone').evaluate(e=>{const d=new DataTransfer();d.items.add(new File(['{}'],'test.json',{type:'application/json'}));e.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:d}));});
 assert.equal(await p.locator('.sync-card').getAttribute('data-sync-state'),'dragging');await p.keyboard.press('Escape');assert.equal(await p.locator('.sync-card').getAttribute('data-sync-state'),'idle');
 await p.locator('input[type="file"]').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from('{"schema_version":2,"student_profile":{"student_id":"FIXTURE"}}')});
 await p.waitForFunction(()=>document.querySelector('.sync-card')?.dataset.syncState==='busy');assert.equal(await p.locator('.sync-upload-icon svg').evaluate(e=>getComputedStyle(e).animationName),'sync-loading-turn');
 await syncReady;assert.ok(releaseSync);await releaseSync();await p.waitForFunction(()=>document.querySelector('.sync-card')?.dataset.syncState==='success');assert.equal(await p.locator('.sync-upload-icon').evaluate(e=>getComputedStyle(e).animationName),'sync-confirm-pop');
 await p.locator('input[type="file"]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{')});await p.waitForFunction(()=>document.querySelector('.sync-card')?.dataset.syncState==='error');
 const pages=[null,'account','account','account','crawler','warehouse','pathway'];
 for(const width of [1440,390,320]){
  const height=width===320?640:1000;await p.setViewportSize({width,height});await p.emulateMedia({reducedMotion:'reduce'});
  if(width<1024)await p.locator('[data-mobile-nav="more"]').click();await p.locator('button[aria-label="Mở hướng dẫn bắt đầu"]:visible').click();
  for(let i=0;i<7;i++){
   await p.waitForFunction(n=>document.querySelector('.tutorial-label')?.textContent.includes(`BƯỚC ${n}/7`),i+1);await p.locator('.tutorial-spotlight').waitFor();
   if(pages[i])await p.locator(`[data-page="${pages[i]}"]`).waitFor();
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const box=await p.locator('.tutorial-caption').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'caption fits');
   if(i<6)await p.locator('.tutorial-next').click();
  }
  await p.getByRole('button',{name:'Hoàn tất',exact:true}).click();await p.locator('.account-tutorial').waitFor({state:'detached'});
 }
 assert.deepEqual(writes,['sync']);assert.deepEqual(errors,[]);
 console.log('PASS effort text padding+no clipping320–1440/light+dark/dynamic budget, sync idle/drag/busy/success/error+reduced/off, 7-step tour routes desktop/mobile, only synthetic sync/no real writes');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
