// OS file drags simulated with DataTransfer/File; EVERY API is mocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const writes=[],otherWrites=[],errors=[];let mode='success',release=null,dashboardReads=0;
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('drl_settings',JSON.stringify({theme:'light',pageAnim:false,uiSound:false})));
 await page.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await page.route('**/api/v1/**',r=>{const endpoint=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){
   if(endpoint==='sync'){
    writes.push(r.request().postDataJSON());const success=()=>r.fulfill({json:{ok:true,result:{student_id:'FIXTURE',semester:'HK1',n_progress:1,n_timetable:1}}});
    if(mode==='hold')return new Promise(resolve=>{release=async()=>{await success();release=null;resolve();};});
    if(mode==='schema')return r.fulfill({json:{ok:false,errors:['student_profile']}});
    if(mode==='network')return r.abort();return success();
   }
   otherWrites.push(endpoint);return r.fulfill({status:403,json:{detail:'Blocked'}});
  }
  if(endpoint==='dashboard')dashboardReads++;
  return r.fulfill({json:endpoint==='auth/me'?{user:{id:901,username:'fixture',display_name:'Bạn và Buddy'}}:endpoint==='auth/config'?{google_ready:false}:endpoint==='activities'?{items:[{id:1,title:'Fixture'}],total:1}:endpoint==='dashboard'?{profile:{full_name:'Sinh viên thử nghiệm',student_id:'FIXTURE',semester:'HK1 2026–2027'},stats:{},totals:{},progress_rows:[],sync_status:{count:writes.length}}:{}});
 });
 const valid={name:'hcmus_sync_fixture.json',text:'{"schema_version":2,"student_profile":{"student_id":"FIXTURE"}}'};
 const begin=async(files=[valid],selector='.sync-dropzone')=>{
  await page.evaluate(({files,selector})=>{const dt=new DataTransfer();for(const f of files)dt.items.add(new File([f.text],f.name,{type:f.type||'application/json'}));window.fixtureTransfer=dt;const target=document.querySelector(selector);for(const type of ['dragenter','dragover'])target.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:dt,clientX:600,clientY:400}));},{files,selector});
  await page.locator('.drop-overlay.on').waitFor({state:'visible',timeout:2000});
 };
 const drop=async(selector='.sync-dropzone')=>{
  await page.locator(selector).evaluate(el=>el.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:window.fixtureTransfer})));
  await page.locator('.drop-overlay.on').waitFor({state:'detached',timeout:1000}); // Before any held read/network resolves.
 };
 const idle=()=>page.locator('.sync-transfer-notice').waitFor({state:'detached'});
 const count=async n=>{for(let tries=0;writes.length<n&&tries<50;tries++)await page.waitForTimeout(20);assert.equal(writes.length,n);};
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(page);await page.locator('.account-chip').click();await page.locator('.sync-dropzone').waitFor();
 // Exact regression: SyncCard stops drop bubbling after a successful first drop.
 const readsBefore=dashboardReads;await begin();await drop();await count(1);await idle();await page.waitForTimeout(80);
 assert.equal(await page.locator('.drop-overlay').count(),0);assert.ok(dashboardReads>readsBefore,'account refreshes after sync');assert.deepEqual(writes[0],{payload:JSON.parse(valid.text)});
 // Nested children can produce arbitrarily many enters; reset is not a balanced
 // counter assumption. Over itself stops bubbling in SyncCard too.
 await begin();await page.locator('.sync-upload-icon svg').evaluate(el=>{for(let i=0;i<5;i++)el.dispatchEvent(new DragEvent('dragenter',{bubbles:true,cancelable:true,dataTransfer:fixtureTransfer}));});await drop('.sync-dropzone strong');await count(2);await idle();
 // Page-wide fallback still works and has a single owner / POST.
 await begin([valid],'.account-page');await drop('.account-page');await count(3);await idle();
 // Local and global invalid files clear the visual and release the lock.
 for(const [file,selector] of [[{name:'not-json.txt',text:'hello'},'.sync-dropzone'],[{name:'broken.json',text:'{'},'.account-page']]){await begin([file],selector);await drop(selector);await page.waitForTimeout(60);await idle();assert.equal(writes.length,3);}
 // Read failures are not misreported as server failures and do not trap the UI.
 await page.evaluate(()=>{window.originalFileText=File.prototype.text;File.prototype.text=function(){return this.name==='unreadable.json'?Promise.reject(Error('fixture read failed')):originalFileText.call(this);};});
 await begin([{name:'unreadable.json',text:'{}'}]);await drop();await page.waitForTimeout(50);await idle();assert.equal(writes.length,3);
 assert.match(await page.locator('.sync-card [role="status"][aria-live="polite"]').innerText(),/Không đọc được file/);
 // Multiple files are rejected explicitly instead of silently taking just one.
 await begin([valid,{name:'second.json',text:'{}'}]);await drop();await idle();assert.equal(writes.length,3);
 // Schema rejection and network error both allow a subsequent new import.
 mode='schema';await begin();await drop();await count(4);await idle();assert.match(await page.locator('.sync-card [role="status"][aria-live="polite"]').innerText(),/thiếu hồ sơ sinh viên/);
 mode='network';await begin();await drop();await count(5);await idle();assert.match(await page.locator('.sync-card [role="status"][aria-live="polite"]').innerText(),/chưa kết nối được máy chủ/);mode='success';
 // Acquire the shared lock BEFORE file.text() resolves; repeated local/global
 // drops and the picker cannot create an additional POST during the read.
 await page.evaluate(()=>{File.prototype.text=function(){if(this.name==='slow.json')return new Promise(resolve=>{window.releaseRead=()=>resolve('{"schema_version":2}');});return originalFileText.call(this);};});
 await begin([{name:'slow.json',text:'{}'}]);await drop();await page.locator('.sync-transfer-notice').waitFor();assert.equal(writes.length,5);
 await begin([valid],'.account-page');await drop('.account-page');assert.equal(writes.length,5);
 await page.locator('input[type=file]').setInputFiles({name:valid.name,mimeType:'application/json',buffer:Buffer.from(valid.text)});assert.equal(writes.length,5);
 await page.evaluate(()=>releaseRead());await count(6);await idle();
 // Slow POST: immediately dismiss the overlay, show a small nonblocking status,
 // reject another drop, and keep actual navigation usable during the request.
 mode='hold';await begin();await drop();await count(7);await page.locator('.sync-transfer-notice').waitFor();assert.equal(await page.locator('.sync-dropzone').isDisabled(),true);
 await begin([valid],'.account-page');assert.match(await page.locator('.drop-box').innerText(),/Buddy đang đồng bộ/);await drop('.account-page');assert.equal(writes.length,7);
 await page.locator('[data-nav-id="settings"]').click();await page.getByRole('switch',{name:'Chuyển động mượt',exact:true}).waitFor();assert.ok(release);mode='success';await release();await idle();await page.locator('.account-chip').click();await page.locator('.sync-dropzone').waitFor();
 // Selecting the same file twice on separate completed turns still works.
 for(let n=8;n<=9;n++){await page.locator('input[type=file]').setInputFiles({name:valid.name,mimeType:'application/json',buffer:Buffer.from(valid.text)});await count(n);await idle();}
 // Pasted JSON uses the same lock and keeps validation feedback inline.
 await page.locator('.sync-manual-entry').evaluate(e=>e.open=true);await page.locator('#sync-json').fill('{');await page.locator('.sync-submit').click();await idle();assert.equal(writes.length,9);
 await page.locator('#sync-json').fill(valid.text);await page.locator('.sync-submit').click();await count(10);await idle();
 // Escape used elsewhere must NOT suppress the next unrelated file drag.
 await page.keyboard.press('Escape');await begin();await page.evaluate(()=>window.dispatchEvent(new Event('dragend')));
 // Cancellation / cleanup paths, including external drags without dragend.
 await begin();await page.keyboard.press('Escape');assert.equal(await page.locator('.drop-overlay').count(),0);
 await page.locator('.sync-dropzone').evaluate(el=>el.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:fixtureTransfer})));assert.equal(await page.locator('.drop-overlay').count(),0);await page.evaluate(()=>window.dispatchEvent(new DragEvent('dragend')));
 for(const event of ['blur','dragend']){await begin();await page.evaluate(type=>window.dispatchEvent(new Event(type)),event);assert.equal(await page.locator('.drop-overlay').count(),0);}
 await begin();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;});assert.equal(await page.locator('.drop-overlay').count(),0);
 await begin();await page.evaluate(()=>document.body.dispatchEvent(new DragEvent('dragleave',{bubbles:true,clientX:-1,clientY:100,dataTransfer:fixtureTransfer})));assert.equal(await page.locator('.drop-overlay').count(),0);
 await begin();await page.locator('.drop-overlay').waitFor({state:'detached',timeout:3000});
 // An empty / protected drop still tears down the visual, even without Files.
 await begin();await page.evaluate(()=>window.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:new DataTransfer()})));assert.equal(await page.locator('.drop-overlay').count(),0);assert.equal(writes.length,10);
 // Text dragging is not file importing and doesn't blanket-prevent editor drops.
 const textDefault=await page.evaluate(()=>{const d=new DataTransfer();d.setData('text/plain','hello');const e=new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:d});document.querySelector('#sync-json').dispatchEvent(e);return e.defaultPrevented;});assert.equal(textDefault,false);assert.equal(await page.locator('.drop-overlay').count(),0);
 for(let i=0;i<12&&await page.locator('.buddy-toast-close').count();i++){await page.locator('.buddy-toast-close').first().click();await page.waitForTimeout(220);}
 // Responsive visual redesign: no modal/focus trap or pointer interception.
 for(const theme of ['light','dark'])for(const [width,height] of [[1440,1000],[1024,768],[768,900],[390,844],[320,640],[640,360]]){
  await page.setViewportSize({width,height});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);await page.locator('.account-chip').focus();await begin();
  assert.equal(await page.locator('.account-chip').evaluate(el=>el===document.activeElement),true);assert.equal(await page.locator('.drop-overlay').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  assert.equal(await page.locator('.drop-overlay [aria-modal=true]').count(),0);
  const box=await page.locator('.drop-box').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,JSON.stringify({theme,width,height,box}));
  assert.ok(await page.locator('.drop-box').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'no clipped overlay content');assert.equal(await page.locator('.drop-box').evaluate(el=>getComputedStyle(el).animationName),'none');
  if(width===1440||width===390){await page.locator('.account-chip').evaluate(el=>el.blur());await page.screenshot({path:`/home/user/pwtest/sync-drop-${theme}-${width}.png`});}
  await page.keyboard.press('Escape');await page.evaluate(()=>window.dispatchEvent(new Event('dragend')));
 }
 // After any number of cancellations, a new valid single drop still succeeds.
 await page.setViewportSize({width:1440,height:1000});await begin();await drop();await count(11);await idle();assert.deepEqual(otherWrites,[]);assert.deepEqual(errors,[]);
 console.log('PASS first-drop regression, nested/global single POST, slow read/request duplicate lock, responsive nonblocking state, picker repeat/paste, invalid/read/schema/network/multifile recovery, Escape/blur/hidden/leave/dragend/stale/empty-drop cleanup, text drag preserved, light/dark 320–1440 + short landscape, no real writes');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
