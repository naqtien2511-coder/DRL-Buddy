// Real built app, synthetic data; all mutations intercepted, never writes live DB.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],writes=[];let status=422;
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){
   if(key==='crawler/bootstrap')return r.fulfill({json:{skipped:true}});
   writes.push(key);assert.equal(key,'profile');
   return r.fulfill({status,json:status===422?{detail:[{loc:['body','target_score'],type:'less_than_equal',ctx:{le:100},msg:'Input should be less than or equal to 100',input:101}]}:{detail:'Traceback: SQLITE internal fixture SECRET'}});
  }
  const json=key==='auth/me'?{user:{id:902,username:'fixture',display_name:'Bạn và Sóng'}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{},score_type_labels:{SELF_DECLARED:'Tự khai chưa xác minh'},stats:{},totals:{},progress_rows:[],sync_status:{count:0}}:key==='activities'?{items:[],total:0}:{};
  return r.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
 await p.locator('.account-chip').click();await p.locator('.profile-save').waitFor();
 const student=p.locator('.profile-card input[placeholder="00000002"]'),semester=p.locator('.profile-card input[placeholder="HK1_2026_2027"]'),save=p.locator('.profile-save');
 await save.click();
 assert.equal(await p.locator('.buddy-toast-message').innerText(),'Bạn điền thêm mã số sinh viên và học kỳ giúp Sóng nhé.');
 assert.equal(await p.locator('.buddy-toast-heading').innerText(),'Sóng nhắc nhẹ nè');assert.equal(writes.length,0,'empty fields blocked locally');
 assert.equal(await student.getAttribute('aria-invalid'),'true');assert.equal(await semester.getAttribute('aria-invalid'),'true');assert.ok(await student.evaluate(e=>document.activeElement===e),'focus first missing field');
 for(const [theme,width]of [['dark',1440],['light',1440],['dark',390],['light',320]]){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.setViewportSize({width,height:1000});
  if(!await p.locator('.buddy-toast').count())await save.click();await p.locator('.buddy-toast').hover();
  const region=await p.locator('.buddy-toast-region').boundingBox();assert.ok(Math.abs(region.x+region.width/2-width/2)<1);assert.ok(region.y>=8&&region.y<=16);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===1440)await p.screenshot({path:`/home/user/previews/Buddy-toast-glass-${theme}.png`});
 }
 await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>document.documentElement.dataset.theme='dark');if(await p.locator('.buddy-toast-close').count())await p.locator('.buddy-toast-close').click();await save.click();await p.locator('.buddy-toast').hover();
 await p.screenshot({path:'/home/user/previews/Buddy-toast-top-center.png'});
 await p.locator('.buddy-toast-close').click();await p.mouse.move(0,0);await p.waitForTimeout(2700);
 assert.equal(await p.locator('.profile-validation-hint').count(),2,'inline help persists after toast expires');
 await student.fill('00000002');assert.equal(await student.getAttribute('aria-invalid'),'false');await save.click();assert.equal(await p.locator('.buddy-toast-message').innerText(),'Bạn điền thêm học kỳ giúp Sóng nhé.');assert.ok(await semester.evaluate(e=>document.activeElement===e));
 await p.locator('.buddy-toast-close').click();await semester.fill(' HK1_2026_2027 ');await save.click();
 assert.equal(await p.locator('.buddy-toast-message').innerText(),'Bạn nhập mục tiêu ĐRL trong khoảng 0–100 điểm nhé.');assert.equal(writes.length,1,'only valid required fields submitted; server still validates constraints');
 await p.locator('.buddy-toast-close').click();status=500;await save.click();assert.match(await p.locator('.buddy-toast-message').innerText(),/Máy chủ đang gặp trục trặc/);assert.doesNotMatch(await p.locator('.buddy-toast-region').innerText(),/Traceback|SECRET|SQLITE|target_score|Input should/);
 await p.mouse.move(0,0);await p.evaluate(()=>document.activeElement?.blur());await p.waitForTimeout(2800);assert.equal(await p.locator('.buddy-toast').count(),0,'real app toast expires at 2.5s');assert.equal(writes.length,2);assert.deepEqual(errors,[]);
 console.log('PASS top-center dark/light320–1440, friendly screenshot error, local required validation+focus+ARIA+persisted hints, server422 numeric explanation/500 safe fallback, 2.5s real expiry, mocked writes only');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
