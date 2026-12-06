const enterWorkspace=require('./enter_workspace.cjs');
// All auth/profile/sync writes intercepted. No real identities or external login.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1568,height:900},reducedMotion:'reduce'});
 const errors=[],writes=[];let user=null,google=false,failLogin=true;
 const out=process.env.IDENTITY_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
 await p.route('**/api/v1/**',async r=>{
  const req=r.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
  if(req.method()!=='GET'){
   writes.push([key,req.postDataJSON()]);
   if(key==='auth/login'||key==='auth/register'){
    await new Promise(resolve=>setTimeout(resolve,250));
    if(failLogin)return r.fulfill({status:401,json:{detail:'Thông tin đăng nhập chưa đúng.'}});
    user={id:909,username:'fixture',display_name:'Bạn sinh viên',email:'fixture@example.test',has_password:true};return r.fulfill({json:{user}});
   }
   if(key==='auth/logout'){user=null;return r.fulfill({json:{ok:true}});}
   return r.fulfill({status:403,json:{detail:'No real mutation'}});
  }
  const json=key==='auth/me'?{user}:key==='auth/config'?{google_ready:google,google_client_id:google?'fixture.apps.googleusercontent.com':''}:key==='dashboard'?{profile:{},sync_status:{count:0},stats:{},totals:{min:0,max:0,max_score:100},progress_rows:[]}:key==='activities'?{items:[],total:0}:key==='schedule'?{items:[]}:{};
  return r.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
 const checklist=p.locator('.quick-start-checklist');
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1568,1440,1280,1024,768,390,320]){
   await p.setViewportSize({width,height:900});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`checklist ${width}`);
   for(const li of await checklist.locator('li').all()){
    const title=await li.locator(':scope > span:nth-child(2)').boundingBox(),action=await li.locator('button').boundingBox();
    const line=await li.locator(':scope > span:nth-child(2)').evaluate(e=>parseFloat(getComputedStyle(e).lineHeight));
    assert.ok(title.height<=line+1,`single-line title ${width}`);assert.ok(action.y>title.y+title.height);
   }
  }
  if(out){await p.setViewportSize({width:1440,height:900});await p.locator('.buddy-chat-launcher').evaluate(e=>e.style.visibility='hidden');await checklist.screenshot({path:`${out}/quick-start-${theme}.png`});await p.locator('.buddy-chat-launcher').evaluate(e=>e.style.visibility='');}
 }
 await p.getByRole('button',{name:'Đăng nhập ngay',exact:true}).click();await p.locator('[data-page="login"]').waitFor();
 assert.equal(await p.locator('.sidebar').count(),0);assert.equal(await p.locator('.account-toolbar').count(),0);
 assert.equal(await p.getByRole('button',{name:'Tiếp tục với Google',exact:true}).count(),0);
 assert.equal(await p.getByRole('heading',{name:'Chào bạn, mình cùng tiến nhé!'}).count(),1);
 await p.getByRole('button',{name:'Đăng nhập',exact:true}).click();await p.getByRole('alert').waitFor();assert.equal(writes.filter(([k])=>k.startsWith('auth/')).length,0);
 await p.getByRole('button',{name:'Đăng ký',exact:true}).click();await p.getByPlaceholder('Họ tên',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Đăng ký',exact:true}).click();assert.match(await p.getByRole('alert').innerText(),/họ tên/);
 await p.getByRole('button',{name:'Đăng nhập',exact:true}).first().click();
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1568,1280,768,390,320]){
   await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`login ${theme}/${width}`);
   await p.getByPlaceholder('Mật khẩu',{exact:true}).scrollIntoViewIfNeeded();assert.ok(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible());
  }
  if(out){await p.setViewportSize({width:1568,height:900});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${out}/login-${theme}.png`});if(theme==='dark'){await p.setViewportSize({width:390,height:844});await p.screenshot({path:`${out}/login-mobile.png`,fullPage:true});}}
 }
 await p.getByRole('button',{name:'Quay lại',exact:true}).click();await checklist.waitFor();assert.match(await p.evaluate(()=>document.activeElement.textContent),/Đăng nhập ngay/);
 await p.locator('.account-chip').click();await p.keyboard.press('Escape');await checklist.waitFor();assert.ok(await p.locator('.account-chip').evaluate(e=>document.activeElement===e));
 await p.locator('.account-chip').click();await p.locator('.login-guest').click();await p.locator('.profile-fields').waitFor();
 assert.ok((await p.locator('#account-profile').boundingBox()).y<(await p.locator('#account-login').boundingBox()).y);
 assert.ok((await p.locator('#account-sync').boundingBox()).y<(await p.locator('#account-login').boundingBox()).y);
 assert.equal(await p.locator('.account-shortcuts').count(),0);assert.equal(await p.locator('.account-mission-steps a').first().getAttribute('href'),'#account-profile');
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1280,1024,768,390,320]){await p.setViewportSize({width,height:1000});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`account ${width}`);}
  if(out){await p.setViewportSize({width:390,height:844});await p.evaluate(()=>scrollTo(0,0));if(theme==='dark')await p.screenshot({path:`${out}/account-mobile.png`,fullPage:true});await p.setViewportSize({width:1568,height:1000});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${out}/account-${theme}.png`,fullPage:true});}
 }
 google=true;await p.getByRole('button',{name:'Đến trang đăng nhập',exact:true}).click();await p.getByRole('button',{name:'Tiếp tục với Google',exact:true}).waitFor();
 assert.equal(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible(),false,'Google configured: local form starts compact');await p.locator('.account-local-login summary').click();assert.ok(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible());
 await p.getByLabel('Tên đăng nhập',{exact:true}).fill('fixture');await p.getByPlaceholder('Mật khẩu',{exact:true}).fill('fixture-password');
 await p.getByRole('button',{name:'Đăng nhập',exact:true}).click();assert.ok(await p.getByRole('button',{name:'Đang xử lý…',exact:true}).isDisabled());
 await p.getByRole('alert').waitFor();assert.match(await p.getByRole('alert').innerText(),/chưa đúng/);assert.ok(await p.getByRole('button',{name:'Đăng nhập',exact:true}).isEnabled());
 failLogin=false;await p.getByPlaceholder('Mật khẩu',{exact:true}).press('Enter');await p.locator('.account-access-card.is-signed-in').waitFor();
 assert.deepEqual(writes.filter(([k])=>k.startsWith('auth/')),[['auth/login',{username:'fixture',password:'fixture-password'}],['auth/login',{username:'fixture',password:'fixture-password'}]]);
 assert.equal(await p.locator('[data-page="login"]').count(),0);
 // Registration stays on the same existing endpoint and submits only explicit fields.
 user=null;await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);await p.locator('.account-chip').click();
 await p.getByRole('button',{name:'Đăng ký',exact:true}).click();
 await p.getByLabel('Tên đăng nhập',{exact:true}).fill('fixture');await p.getByPlaceholder('Họ tên',{exact:true}).fill('Bạn sinh viên');await p.getByPlaceholder('Email',{exact:true}).fill('fixture@example.test');await p.getByPlaceholder('Mật khẩu',{exact:true}).fill('fixture-password');
 await p.getByRole('button',{name:'Đăng ký',exact:true}).click();await p.locator('.dashboard-hero').waitFor();
 assert.deepEqual(writes.filter(([k])=>k==='auth/register'),[['auth/register',{username:'fixture',password:'fixture-password',display_name:'Bạn sinh viên',email:'fixture@example.test'}]]);
 assert.ok(writes.every(([k])=>['auth/login','auth/register','crawler/bootstrap'].includes(k)));assert.deepEqual(errors,[]);
 console.log('PASS Buddy login/register validation,Google availability,no fake providers,Enter+busy+error+success,return focus,shared-data notice,account profile+JSON first,checklist 320–1568 one-line/action separation,light/dark/mobile,no unexpected writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
