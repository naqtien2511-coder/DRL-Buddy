const enterWorkspace=require('./enter_workspace.cjs');
// Isolated fixtures only. Never authenticate, sync or save real records.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1568,height:900}});const errors=[],writes=[];let google=true;
 const out=process.env.LOGIN_FINISHING_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_last_google',JSON.stringify({name:'Harry Cooper (Quang Tiến)',email:'fixture@example.test'}));window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 await p.route('**/api/v1/**',r=>{
  const q=r.request(),key=new URL(q.url()).pathname.split('/api/v1/')[1];
  if(q.method()!=='GET'){writes.push(key);return r.fulfill({status:403,json:{detail:'No real mutation'}});}
  const json=key==='auth/me'?{user:null}:key==='auth/config'?{google_ready:google,google_client_id:google?'fixture.apps.googleusercontent.com':''}:key==='dashboard'?{profile:{student_id:'FIXTURE',semester:'HK1_2026_2027'},sync_status:{count:0},stats:{n_posts:1},totals:{},progress_rows:[]}:key==='activities'?{items:[],total:0}:{};
  return r.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
 await p.evaluate(()=>document.documentElement.dataset.theme='dark');
 for(const selector of ['.quick-start-description','.quick-start-scope'])assert.equal(await p.locator(selector).first().evaluate(e=>getComputedStyle(e).color),selector==='.quick-start-description'?'rgb(203, 213, 225)':'rgb(148, 163, 184)');
 const login=p.locator('.buddy-login'),local=p.locator('.account-local-login'),g=p.locator('.google-btn');
 await p.locator('.account-chip').click();await login.waitFor();
 assert.equal(await login.getAttribute('data-phase'),'entering');
 assert.equal(await login.evaluate(e=>getComputedStyle(e).animationName),'buddy-login-in');
 assert.equal(await p.locator('.login-form-panel').evaluate(e=>getComputedStyle(e).animationName),'buddy-login-card-in');
 await p.waitForFunction(()=>document.querySelector('.buddy-login')?.dataset.phase==='idle');
 assert.equal(await login.evaluate(e=>getComputedStyle(e).animationName),'none');
 assert.equal(await local.getAttribute('open'),null);assert.equal(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible(),false);
 assert.equal(await p.getByText('Bạn từng dùng phương thức đăng nhập cũ?',{exact:true}).count(),0);
 assert.ok(await p.getByText('Quên tên đăng nhập hoặc cần hỗ trợ?',{exact:true}).isVisible());
 await g.focus();await p.keyboard.press('Tab');assert.ok(await local.locator('summary').evaluate(e=>e===document.activeElement),'Google first then local disclosure in keyboard order');
 for(const theme of ['dark','light']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const [width,height] of [[1568,900],[1440,900],[1366,768],[1280,720],[768,900],[390,844],[320,568]]){
   await p.setViewportSize({width,height});await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(30);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width} no horizontal overflow`);
   const boxes=await p.locator('.login-form-panel').evaluate(e=>({card:e.getBoundingClientRect().toJSON(),footer:document.querySelector('.login-footer').getBoundingClientRect().toJSON(),g:document.querySelector('.google-btn').getBoundingClientRect().toJSON(),local:document.querySelector('.account-local-login').getBoundingClientRect().toJSON()}));
   assert.ok(boxes.g.bottom<boxes.local.top,'Google above local form');
   const title=await g.locator('.g-title').evaluate(e=>({h:e.getBoundingClientRect().height,line:parseFloat(getComputedStyle(e).lineHeight),scroll:e.scrollWidth,width:e.clientWidth}));assert.ok(title.h<=title.line+1&&title.scroll<=title.width+1,'Google label one line, not squeezed');
   assert.equal(await g.locator('.g-sub').getAttribute('title'),'Harry Cooper (Quang Tiến) · fixture@example.test');
   if(width>=1280){assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'compact default no vertical scroll');assert.ok(boxes.card.bottom+16<=boxes.footer.top,'card clear of footer');
    const f=await p.locator('.login-footer > span').last().evaluate(e=>({h:e.getBoundingClientRect().height,line:parseFloat(getComputedStyle(e).lineHeight)}));assert.ok(f.h<=f.line+1,'desktop footer disclosure single line');}
  }
  if(out){await p.setViewportSize({width:1568,height:900});await p.locator('#login-welcome').focus();await p.screenshot({path:`${out}/google-first-${theme}.png`});if(theme==='dark'){await p.setViewportSize({width:390,height:844});await p.screenshot({path:`${out}/google-first-mobile.png`,fullPage:true});}}
 }
 // Registration should breathe below Google, including remembered long names.
 await p.getByRole('button',{name:'Đăng ký',exact:true}).click();
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,768,390,320]){
   await p.setViewportSize({width,height:900});
   const gap=await p.locator('.auth-local-form').evaluate(e=>e.getBoundingClientRect().top-document.querySelector('.auth-provider-group').getBoundingClientRect().bottom);
   assert.ok(gap>=17.9&&gap<=20,`${theme}/${width} registration provider gap ${gap}`);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.setViewportSize({width:1440,height:1000});await p.screenshot({path:`/home/user/previews/Buddy-register-spacing-${theme}.png`});
 }
 await p.getByRole('button',{name:'Đăng nhập',exact:true}).first().click();
 await local.locator('summary').focus();await p.keyboard.press('Enter');assert.ok(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible());
 await p.getByRole('button',{name:'Đăng nhập',exact:true}).click();await p.getByRole('alert').waitFor();assert.match(await p.getByRole('alert').innerText(),/tên đăng nhập/);
 await p.locator('.login-back').click();assert.equal(await login.getAttribute('data-phase'),'leaving');assert.notEqual(await login.getAttribute('inert'),null);assert.equal(await login.evaluate(e=>getComputedStyle(e).animationName),'buddy-login-out');
 await login.waitFor({state:'detached'});assert.ok(await p.locator('.account-chip').evaluate(e=>e===document.activeElement));
 // Preference changes during an exit complete it promptly, not via a stale timer.
 await p.setViewportSize({width:1440,height:900});await p.locator('.account-chip').click();await login.waitFor();await p.keyboard.press('Escape');await p.emulateMedia({reducedMotion:'reduce'});await login.waitFor({state:'detached'});
 await p.locator('.account-chip').click();await login.waitFor();assert.equal(await login.getAttribute('data-login-motion'),'off');await p.waitForTimeout(350);assert.equal(await login.count(),1,'old exit timer cannot close new login');
 assert.equal(await p.locator('.login-form-panel').evaluate(e=>getComputedStyle(e).animationName),'none');await p.locator('.login-back').click();await login.waitFor({state:'detached'});
 await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
 await p.locator('.account-chip').click();await login.waitFor();assert.equal(await login.getAttribute('data-login-motion'),'off');
 await p.locator('.login-guest').click();await p.locator('.profile-fields').waitFor();
 assert.match(await p.locator('.account-overview-strip').innerText(),/HK1_2026_2027/);assert.match(await p.locator('.account-overview-strip').innerText(),/Chưa nhập JSON thành công/);
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1568,1280,1024,768,390,320]){await p.setViewportSize({width,height:1000});await p.waitForTimeout(40);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'account responsive');}
  if(out){await p.setViewportSize({width:1568,height:1000});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${out}/account-refresh-${theme}.png`,fullPage:true});}
 }
 google=false;await p.locator('.account-login-invite button').click();await p.locator('.auth-provider-unavailable').waitFor();assert.ok(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible(),'unconfigured local form not collapsed');assert.equal(await g.count(),0);
 assert.ok(writes.every(k=>k==='crawler/bootstrap'));assert.deepEqual(errors,[]);
 console.log('PASS Google first+long name single-line,collapsed local keyboard disclosure+validation,compact card+single-line footer1280x720,bright quickstart copy,real enter/exit+inert+focus+cleanup,reduce/off/mid-exit preference,account data first+real snapshot,responsive320–1568,unconfigured fallback,no real writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
