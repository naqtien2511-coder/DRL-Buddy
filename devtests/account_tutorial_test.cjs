const enterWorkspace=require('./enter_workspace.cjs');
// All account APIs are fixtures; guide navigation must never authenticate/write.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try {
  const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[],writes=[];let google=true,user=null;
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};});
  await p.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await p.route('**/api/v1/**',r=>{
   if(r.request().method()!=='GET'){writes.push(r.request().url());return r.fulfill({status:403,json:{detail:'write blocked'}});}
   const route=new URL(r.request().url()).pathname.split('/api/v1/')[1];
   return r.fulfill({json:route==='auth/me'?{user}:route==='auth/config'?{google_ready:google,google_client_id:google?'tutorial.apps.googleusercontent.com':''}:route==='dashboard'?{profile:{},stats:{},progress_rows:[],totals:{},score_type_labels:{SELF_DECLARED:'Tự khai báo'}}:{}});
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  const launcher=p.getByRole('button',{name:'Mở hướng dẫn bắt đầu',exact:true});
  const guide=p.locator('.account-tutorial');
  const next=()=>p.getByRole('button',{name:'Tiếp theo',exact:true}).click();
  const prev=()=>p.getByRole('button',{name:'Trước',exact:true}).click();
  const step=async n=>{await p.waitForFunction(({n,total})=>document.querySelector('.tutorial-label')?.textContent.includes(`BƯỚC ${n}/${total}`),{n,total:user?7:4});await p.locator('.tutorial-spotlight').waitFor();await p.waitForTimeout(80);};
  const fit=async()=>{
   const panel=await p.locator('.tutorial-caption').boundingBox();const ring=await p.locator('.tutorial-spotlight').boundingBox();
   const {w,h,scrollWidth}=await p.evaluate(()=>({w:innerWidth,h:innerHeight,scrollWidth:document.documentElement.scrollWidth}));
   assert.ok(panel.x>=0&&panel.y>=0&&panel.x+panel.width<=w&&panel.y+panel.height<=h+1,JSON.stringify(panel));
   assert.ok(ring.y>=0&&(ring.y+ring.height<=panel.y-10 || panel.y+panel.height<=ring.y-10 || ring.x+ring.width<=panel.x-10 || panel.x+panel.width<=ring.x-10),'popover must not overlap spotlight');
   assert.ok(panel.width<=380,'compact anchored popover');
   assert.ok(scrollWidth<=w,'no horizontal overflow');
   for(const name of ['Bỏ qua','Trước',await p.locator('.tutorial-next').innerText()]) assert.ok(await guide.getByRole('button',{name,exact:true}).isVisible());
  };
  assert.equal(await guide.count(),0,'no automatic first-visit tour');
  await launcher.click();await step(1);
  assert.equal(await p.getByRole('button',{name:'Trước',exact:true}).isEnabled(),false);
  await fit();await next();await step(2);
  assert.match(await p.locator('#account-tutorial-title').innerText(),/Cách 1/);
  assert.equal(await p.locator('.tutorial-next').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(45, 212, 191)');
  const ring=await p.locator('.tutorial-spotlight').boundingBox(),googleBox=await p.locator('.google-btn').boundingBox();
  assert.ok(Math.abs(googleBox.x-ring.x-10)<2&&Math.abs(googleBox.y-ring.y-10)<2,'10px padding');
  assert.match(await p.locator('.tutorial-tip').innerText(),/← →.*Esc/);
  assert.doesNotMatch(await guide.innerText(),/MINH HỌA GIAO DIỆN|TRONG GIF/);
  await p.keyboard.press('ArrowRight');await step(3);
  assert.notEqual(await p.locator('.account-local-login').getAttribute('open'),null);
  await prev();await step(2);
  assert.equal(await p.locator('.account-local-login').getAttribute('open'),null);
  await p.keyboard.press('ArrowLeft');await step(1);await next();await step(2);
  // Focus trap: repeated Tab never enters the underlying authentication form.
  for(let i=0;i<9;i++){await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>!!document.activeElement.closest('.account-tutorial')));}
  for(const theme of ['dark','light']){
   await p.evaluate(theme=>{document.documentElement.dataset.theme=theme;},theme);
   for(const [width,height] of [[1440,900],[1366,768],[768,900],[390,844],[320,640]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(120);await fit();
    if(width===320){await next();await step(3);await fit();await next();await step(4);await fit();await prev();await step(3);await prev();await step(2);}
   }
   await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(100);
   await p.screenshot({path:`/home/user/pwtest/tutorial-interactive-${theme}.png`});
  }
  assert.equal(await p.locator('.tutorial-spotlight').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
  await p.waitForTimeout(50);
  assert.equal(await p.locator('.tutorial-spotlight').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
  await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));dispatchEvent(new Event('settings:changed'));});
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.keyboard.press('Escape');assert.equal(await guide.count(),0);
  assert.equal(await launcher.evaluate(e=>e===document.activeElement),true,'restore launcher focus');
  await launcher.click();await step(1);await p.getByRole('button',{name:'Bỏ qua',exact:true}).click();assert.equal(await guide.count(),0);
  await launcher.click();await step(1);await next();await step(2);await next();await step(3);await next();await step(4);
  assert.ok(await p.locator('[data-tutorial="register-tab"]').evaluate(e=>e.className.includes('bg-white')));
  await p.getByRole('button',{name:'Hoàn tất',exact:true}).click();assert.equal(await guide.count(),0);
  // Config missing: show local credentials, not owner-only Client ID guidance.
  google=false;await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);await launcher.click();await next();await step(2);
  await p.waitForFunction(()=>document.querySelector('#account-tutorial-title')?.textContent.includes('khả dụng'));
  assert.ok(await p.locator('[data-tutorial="local-form"]').isVisible());
  await next();await step(3);await p.keyboard.press('Escape');
  // An existing signed-in user gets useful account/profile/sync steps, never logout.
  user={id:777,username:'fixture',display_name:'Fixture Student',email:'fixture@example.test',google_linked:true,has_password:true};
  await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);await launcher.click();await next();await step(2);
  assert.match(await p.locator('#account-tutorial-title').innerText(),/đã đăng nhập/);
  await next();await step(3);assert.match(await p.locator('#account-tutorial-description').innerText(),/lưu riêng theo tài khoản/);
  await next();await step(4);assert.match(await p.locator('#account-tutorial-description').innerText(),/JSON/);
  await p.keyboard.press('Escape');assert.equal(await guide.count(),0);
  assert.equal(await p.locator('.tutorial-spotlight').count(),0);
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log('PASS opt-in/replay,real Prev/Next/Skip/Finish,arrows/Escape,focus trap+return,10px ring,teal CTA,light+dark320–1440,unconfigured Google,signed-in path,no auth/writes/errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
