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
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', { waitUntil: 'networkidle' });
  await p.locator('.account-chip').click();
  await p.locator('.profile-fields').waitFor();
  const local = p.locator('.account-local-login');
  await local.waitFor();
  assert.equal(await local.getAttribute('open'), null);
  assert.equal(await p.getByPlaceholder('Mật khẩu', { exact: true }).isVisible(), false);
  assert.ok(await p.getByRole('button', { name: 'Tiếp tục bằng Fixture Student' }).isVisible());
  await local.locator('summary').focus(); await p.keyboard.press('Enter');
  assert.ok(await p.getByPlaceholder('Mật khẩu', { exact: true }).isVisible());
  await local.locator('summary').click();
  await p.locator('.account-auth-panel').getByRole('button', { name: 'Đăng ký', exact: true }).click();
  assert.ok(await p.getByPlaceholder('Họ tên', { exact: true }).isVisible());
  assert.equal(await local.count(), 0);
  await p.locator('.account-auth-panel').getByRole('button', { name: 'Đăng nhập', exact: true }).first().click();
  assert.equal(await local.getAttribute('open'), null);
  const guide = p.locator('.sync-json-guide');
  if(await guide.getAttribute('open')===null)await guide.locator('summary').click();
  assert.ok(await guide.getByText('chrome://extensions', { exact: true }).isVisible());
  assert.equal(await guide.locator('a[download]').getAttribute('href'), '/api/extension/download');
  assert.match(await guide.innerText(), /Quét trang/);
  assert.match(await guide.innerText(), /Xuất hcmus_sync.json/);
  assert.match(await guide.innerText(), /lưu chung/);
  for (const theme of ['light', 'dark']) {
   await p.evaluate(t => document.documentElement.dataset.theme = t, theme);
   for (const width of [1440,1280,1024,768,390,320]) {
    await p.setViewportSize({ width, height: 1050 });
    await p.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme}/${width} overflow`);
    if (width >= 1280) {
     const profile = await p.locator('.profile-card').boundingBox();
     const sync = await p.locator('.sync-card').boundingBox();
     assert.ok(Math.abs(profile.y + profile.height - sync.y - sync.height) < 2, `${theme}/${width} unequal bottoms with expanded guide`);
    }
   }
  }
  await p.setViewportSize({ width: 1440, height: 1050 });
  await guide.locator('summary').click();
  await local.locator('summary').click();
  await p.getByPlaceholder(/Tên đăng nhập/).fill('fixture');
  await p.getByPlaceholder('Mật khẩu', { exact: true }).fill('fixture-password');
  await local.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await p.locator('.account-access-card.is-signed-in').waitFor();
  assert.deepEqual(logins, [{ username: 'fixture', password: 'fixture-password' }]);
  user = null; configured = false;
  await p.reload({ waitUntil: 'networkidle' }); await p.locator('.account-chip').click();
  await p.getByPlaceholder(/Tên đăng nhập/).waitFor();
  assert.ok(await p.getByPlaceholder('Mật khẩu', { exact: true }).isVisible());
  assert.equal(await local.count(), 0);
  assert.equal(await p.locator('.google-btn').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS Google-first collapsed local login,keyboard disclosure,registration expanded,unconfigured Google fallback,local login payload,JSON extension guide/download,stretched card bottoms with guide expanded,light+dark320–1440,no errors');
 } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
