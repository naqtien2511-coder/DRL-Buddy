const enterWorkspace=require('./enter_workspace.cjs');
// Local-only; all authentication writes mocked.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const b = await chromium.launch();
 try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce' });
  const errors = [], logins = []; let configured = true, user = null;
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => {
   localStorage.setItem('drl_last_google', JSON.stringify({ name: 'Fixture Student', email: 'fixture@example.test' }));
   window.google = { accounts: { id: { initialize() {}, renderButton() {}, prompt() {} } } };
  });
  await p.route('https://accounts.google.com/**', r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await p.route('**/api/v1/auth/me', r => r.fulfill({ json: { user } }));
  await p.route('**/api/v1/auth/config', r => r.fulfill({ json: { google_ready: configured, google_client_id: configured ? '123-test.apps.googleusercontent.com' : '' } }));
  await p.route('**/api/v1/auth/login', r => {
   logins.push(r.request().postDataJSON());
   user = { id: 909, username: 'fixture', display_name: 'Fixture Student', email: 'fixture@example.test', has_password: true, google_linked: false };
   return r.fulfill({ json: { user } });
  });
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', { waitUntil: 'networkidle' });await enterWorkspace(p);
  await p.locator('.account-chip').click();
  await p.locator('[data-page="login"]').waitFor();
  assert.equal(await p.getByPlaceholder('Mật khẩu', {exact:true}).isVisible(),false);
  assert.ok(await p.getByRole('button', {name:'Tiếp tục với Google — Fixture Student'}).isVisible());
  await p.getByRole('button',{name:'Đăng ký',exact:true}).click();
  await p.getByPlaceholder('Họ tên',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Đăng nhập',exact:true}).first().click();
  await p.locator('.login-guest').click();await p.locator('.profile-card[aria-busy="false"]').waitFor();
  const guide=p.locator('.sync-json-guide');
  if(await guide.getAttribute('open')===null)await guide.locator('summary').click();
  await p.waitForTimeout(80);
  assert.ok(await guide.getByText('chrome://extensions',{exact:true}).isVisible());
  assert.equal(await guide.locator('.sync-extension-download[download]').getAttribute('href'),'/api/extension/download');
  assert.match(await guide.innerText(),/Quét trang/);assert.match(await guide.innerText(),/Xuất hcmus_sync.json/);assert.match(await p.locator('.sync-storage-note').innerText(),/tài khoản/);
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const width of [1440,1280,1024,768,390,320]){
    await p.setViewportSize({width,height:1050});
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width} overflow`);
    const profile=await p.locator('#account-profile').boundingBox(),sync=await p.locator('#account-sync').boundingBox(),security=await p.locator('#account-login').boundingBox();
    assert.ok(profile.y<security.y&&sync.y<security.y,'data before security');
    if(width>=1280)assert.ok(Math.abs(profile.y-sync.y)<2,'data cards top aligned, not stretched into empty panels');
   }
  }
  await p.setViewportSize({width:1440,height:1050});await p.getByRole('button',{name:'Đăng nhập ĐRL Buddy',exact:true}).click();
  await p.locator('.account-local-login summary').click();await p.getByPlaceholder(/Tên đăng nhập/).fill('fixture');await p.getByPlaceholder('Mật khẩu',{exact:true}).fill('fixture-password');
  await p.getByRole('button',{name:'Đăng nhập',exact:true}).click();await p.locator('.account-access-card.is-signed-in').waitFor();
  assert.deepEqual(logins,[{username:'fixture',password:'fixture-password'}]);
  user=null;configured=false;await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);await p.locator('.account-chip').click();
  await p.getByPlaceholder(/Tên đăng nhập/).waitFor();assert.ok(await p.getByPlaceholder('Mật khẩu',{exact:true}).isVisible());
  assert.equal(await p.locator('.google-btn').count(),0);assert.deepEqual(errors,[]);
  console.log('PASS dedicated login with local form+configured Google,registration,Google unavailable fallback,local payload,JSON guide/download,data cards top aligned+before security,light/dark320–1440,no errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
