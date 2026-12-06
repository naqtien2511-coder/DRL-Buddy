// Public entry contract. All auth/crawl/student mutations are fixtures only.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1568,height:900},reducedMotion:'reduce'});
 const errors=[],reads=[],writes=[];let user=null,releaseAuth;let hold=new Promise(r=>releaseAuth=r);
 const out=process.env.LANDING_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/v1/**',async r=>{
  const q=r.request(),key=new URL(q.url()).pathname.split('/api/v1/')[1];
  if(q.method()!=='GET'){
   writes.push([key,q.postDataJSON()]);
   if(key==='auth/login'||key==='auth/register'){user={id:909,username:'fixture',display_name:'Fixture Student',has_password:true};return r.fulfill({json:{user}});}
   if(key==='auth/logout'){user=null;return r.fulfill({json:{ok:true}});}
   if(key==='crawler/bootstrap')return r.fulfill({json:{state:'has_activities',activity_count:1}});
   return r.fulfill({status:403,json:{detail:'No real writes'}});
  }
  reads.push(key);if(key==='auth/me'&&hold)await hold;
  return r.fulfill({json:key==='auth/me'?{user}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{},stats:{n_activities:1},totals:{},progress_rows:[]}:key==='activities'?{items:[{id:1,title:'Fixture'}],total:1}:key==='schedule'?{items:[]}:{} });
 });
 const base=process.env.BASE_URL||'http://127.0.0.1:20241';
 await p.goto(base,{waitUntil:'domcontentloaded'});await p.getByRole('status').getByText('Đang chuẩn bị ĐRL Buddy…',{exact:true}).waitFor();
 assert.equal(await p.locator('.dashboard').count(),0);assert.equal(await p.locator('[data-page="landing"]').count(),0);assert.ok(reads.every(k=>k==='auth/me'));assert.deepEqual(writes,[]);
 releaseAuth();hold=null;await p.locator('[data-page="landing"]').waitFor();
 assert.equal(await p.locator('.account-toolbar').count(),0);assert.equal(await p.locator('.mobile-navigation').count(),0);assert.equal(await p.locator('.buddy-chat-launcher').count(),0);
 assert.equal(await p.getByRole('heading',{level:1}).count(),1);assert.match(await p.locator('.landing-data-note').innerText(),/dùng chung.*chưa tách riêng/);
 assert.ok(reads.every(k=>k==='auth/me'),'marketing page does not read shared student data or inventory');assert.deepEqual(writes,[]);
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const [width,height] of [[1568,900],[1440,900],[1280,720],[1024,768],[768,900],[390,844],[320,568]]){
   await p.setViewportSize({width,height});await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.evaluate(()=>document.fonts.ready);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width} no horizontal overflow`);
   for(const selector of ['.landing-primary','.landing-secondary','.landing-guest-entry']){
    const e=p.locator(selector).first();assert.ok(await e.isVisible());const box=await e.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1,'CTA inside viewport width');
   }
   const title=await p.locator('#landing-title').boundingBox(),header=await p.locator('.landing-header').boundingBox();assert.ok(title.y>=header.y+header.height,'hero below header');
   for(const a of await p.locator('a[href^="#"]').all()){const href=await a.getAttribute('href');assert.equal(await p.locator(href).count(),1,`real target ${href}`);}
  }
  if(out){await p.setViewportSize({width:1568,height:900});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${out}/landing-${theme}.png`});await p.screenshot({path:`${out}/landing-full-${theme}.png`,fullPage:true});await p.setViewportSize({width:390,height:844});await p.screenshot({path:`${out}/landing-mobile-${theme}.png`,fullPage:true});}
 }
 await p.setViewportSize({width:1440,height:900});await p.locator('.landing-top-nav a').first().click();assert.ok(await p.evaluate(()=>scrollY>200));
 await p.locator('.landing-footer a').click();await p.locator('[data-landing-action="hero-start"]').click();await p.getByRole('heading',{name:'Tạo tài khoản',exact:true}).waitFor();
 assert.deepEqual(writes,[],'start/login does not itself trigger collection or import');await p.locator('.login-back').click();await p.locator('[data-page="landing"]').waitFor();await p.waitForFunction(()=>document.activeElement.dataset.landingAction==='hero-start');
 await p.locator('.landing-login').click();await p.getByRole('heading',{name:'Đăng nhập',exact:true}).waitFor();await p.keyboard.press('Escape');await p.locator('[data-page="landing"]').waitFor();await p.waitForFunction(()=>document.activeElement.dataset.landingAction==='header-login');
 const dark=await p.locator('html').getAttribute('data-theme');await p.locator('.landing-theme').click();assert.notEqual(await p.locator('html').getAttribute('data-theme'),dark);
 await p.locator('[data-landing-action="footer-guest"]').click();await p.locator('.account-toolbar').waitFor();assert.equal(await p.evaluate(()=>scrollY),0,'footer exploration starts workspace at top');await p.locator('.quick-start-checklist').waitFor();assert.ok(reads.includes('dashboard'));
 // Explicit guest access is not silently persisted; a fresh page load is public.
 await p.reload({waitUntil:'networkidle'});await p.locator('[data-page="landing"]').waitFor();
 await p.locator('.landing-login').click();await p.getByLabel('Tên đăng nhập',{exact:true}).fill('fixture');await p.getByPlaceholder('Mật khẩu',{exact:true}).fill('fixture-password');await p.getByRole('button',{name:'Đăng nhập',exact:true}).click();await p.locator('.dashboard-hero').waitFor();assert.equal(await p.locator('[data-page="dashboard"]').count(),1);
 await p.reload({waitUntil:'networkidle'});await p.locator('.account-menu-trigger').waitFor();assert.equal(await p.locator('[data-page="landing"]').count(),0,'signed-in users bypass marketing');
 await p.locator('.account-menu-trigger').click();await p.getByRole('menuitem',{name:/Đăng xuất/}).click();await p.locator('[data-page="landing"]').waitFor();
 // Existing login guest entry must still enter the account workspace, not loop.
 await p.locator('.landing-login').click();await p.locator('.login-guest').click();await p.locator('.profile-fields').waitFor();assert.equal(await p.locator('[data-page="landing"]').count(),0);
 await p.reload({waitUntil:'networkidle'});await p.locator('[data-page="landing"]').waitFor();assert.equal(await p.locator('.landing-hero-art').evaluate(e=>getComputedStyle(e).animationName),'none','OS reduce disables arrival');
 await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});assert.equal(await p.locator('.landing-hero-art').evaluate(e=>getComputedStyle(e).animationName),'none','UI off disables arrival');
 await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));dispatchEvent(new Event('settings:changed'));});await p.waitForFunction(()=>document.querySelector('[data-buddy-motion]')?.dataset.buddyMotion==='on');assert.equal(await p.locator('.landing-hero-art').evaluate(e=>getComputedStyle(e).animationName),'landing-arrive');await p.waitForFunction(()=>document.querySelector('.buddy-landing').getAnimations({subtree:true}).filter(a=>a.animationName==='landing-arrive').every(a=>a.playState!=='running'));assert.equal(await p.locator('.buddy-landing').evaluate(e=>e.getAnimations({subtree:true}).filter(a=>a.animationName==='landing-arrive'&&a.playState==='running').length),0,'arrival is finite');
 assert.ok(writes.every(([k])=>['auth/login','auth/register','auth/logout','crawler/bootstrap'].includes(k)));assert.deepEqual(errors,[]);
 console.log('PASS default guest landing,auth loading gate/no workspace flash,no dashboard/inventory/crawl/import before consent,register/login/close+focus,guest workspace+reload,signed-in bypass+logout,privacy+illustrations,responsive320–1568 light/dark,real anchors,theme,off/reduce,no real writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
