// MUTATING real API test: synthetic isolated server ONLY, never a live database.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:20243';
assert.equal(process.env.ALLOW_SYNTHETIC_ACCOUNT_WRITES,'1','Explicitly enable only on a synthetic DB');
assert.ok(/^http:\/\/127\.0\.0\.1:20243$/.test(base),'Only the dedicated isolated test server is allowed');
(async()=>{const browser=await chromium.launch();try{
 const id=Date.now().toString(36),users=[`qaa_${id}`,`qab_${id}`],contexts=[],errors=[];
 async function context(){const c=await browser.newContext({viewport:{width:1440,height:1100},reducedMotion:'reduce'});contexts.push(c);await c.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});await c.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));return c;}
 const a=await context(),b=await context();
 for(const [c,username]of [[a,users[0]],[b,users[1]]])assert.equal((await c.request.post(base+'/api/v1/auth/register',{data:{username,password:'synthetic-password',display_name:'Bạn kiểm thử'}})).status(),200);
 const page=await a.newPage();page.on('pageerror',e=>errors.push(e.message));
 async function account(p){await p.goto(base,{waitUntil:'networkidle'});await p.locator('.account-chip').click();await p.locator('.profile-card[aria-busy="false"]').waitFor();}
 const payload=(name,score)=>({sync_source:'HCMUS_CHROME_EXTENSION_V1',student_profile:{student_id:'00000002',semester:'HK1_2026_2027',full_name:name,faculty:'Khoa kiểm thử',current_total_score:score},drl_progress:[{criterion_code:'TC_1',current_score:5,max_score:20}],timetable:[{course_code:name,course_name:'Môn học kiểm thử',day_of_week:'Monday',start_time:'08:00',end_time:'09:00'}]});
 await account(page);assert.equal(await page.locator('.profile-card input[placeholder="00000002"]').inputValue(),'');
 await page.locator('input[type=file]').setInputFiles({name:'synthetic-sync.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload('Sinh viên kiểm thử A',50)))});
 await page.waitForFunction(()=>document.querySelector('.profile-card input[placeholder="00000002"]')?.value==='00000002');
 await page.locator('.sync-storage-note').filter({hasText:'đã được lưu cho tài khoản này'}).waitFor();
 assert.ok((await b.request.get(base+'/api/v1/profile')).ok());assert.deepEqual((await (await b.request.get(base+'/api/v1/profile')).json()).profile,{});
 assert.equal((await b.request.post(base+'/api/v1/sync',{data:{payload:payload('Sinh viên kiểm thử B',20)}})).status(),200);
 // Reload and a completely new browser context/login both restore account A, not latest B.
 await account(page);assert.equal(await page.getByRole('textbox',{name:'Họ và tên',exact:true}).inputValue(),'Sinh viên kiểm thử A');assert.equal(await page.locator('#sync-json').inputValue(),'');
 assert.match(await page.locator('.sync-storage-note').innerText(),/Không cần nhập lại JSON/);
 const fresh=await context();assert.equal((await fresh.request.post(base+'/api/v1/auth/login',{data:{username:users[0],password:'synthetic-password'}})).status(),200);
 const returning=await fresh.newPage();returning.on('pageerror',e=>errors.push(e.message));await account(returning);
 assert.equal(await returning.getByRole('textbox',{name:'Họ và tên',exact:true}).inputValue(),'Sinh viên kiểm thử A');
 assert.equal((await (await fresh.request.get(base+'/api/v1/dashboard')).json()).profile.current_total_score,50);
 assert.equal((await (await fresh.request.get(base+'/api/v1/schedule')).json()).items[0].course_code,'Sinh viên kiểm thử A');
 for(const theme of ['dark','light']){
  await returning.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1568,1440,1280,1100,1099,768,390,320]){
   await returning.setViewportSize({width,height:1100});
   const profile=await returning.locator('.profile-card').boundingBox(),sync=await returning.locator('.sync-card').boundingBox();
   if(width>=1100){assert.ok(Math.abs(profile.y-sync.y)<1,'same top');assert.ok(Math.abs(profile.height-sync.height)<1,`${theme}/${width} equal panel heights: ${profile.height}/${sync.height}`);}
   else assert.ok(sync.y>=profile.y+profile.height,'mobile stacked without overlap');
   assert.ok(await returning.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
  }
 }
 await returning.setViewportSize({width:1440,height:1100});await returning.evaluate(()=>document.documentElement.dataset.theme='dark');
 await returning.locator('.profile-card').scrollIntoViewIfNeeded();await returning.locator('.account-workspace').screenshot({path:'/home/user/previews/Buddy-account-owned-sync.png'});
 await returning.locator('.sync-json-guide > summary').click();
 assert.ok(Math.abs((await returning.locator('.profile-card').boundingBox()).height-(await returning.locator('.sync-card').boundingBox()).height)<1,'equal heights with expanded instructions');
 await returning.getByRole('button',{name:'Xem video hướng dẫn lấy file JSON',exact:true}).click();assert.ok(Math.abs((await returning.locator('.profile-card').boundingBox()).height-(await returning.locator('.sync-card').boundingBox()).height)<1,'equal heights with video');
 assert.deepEqual(errors,[]);
 console.log('PASS real API/register/session+JSON file sync/reload/new-browser-login restore A after sameSID B sync, private schedule+receipts, empty editor not lost data, equal panel heights1100–1568 including guide/video, stacked320–1099, both themes/no errors; writes ONLY synthetic DB');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
