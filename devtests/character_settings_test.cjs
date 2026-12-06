const enterWorkspace=require('./enter_workspace.cjs');
// Local-only UI tests. PLAYWRIGHT_MODULE=/path/to/playwright-core node this-file.cjs
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const b = await chromium.launch();
 try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [], retiredRequests = [], writes = [];
  p.on('pageerror', e => errors.push(e.message));
  let user = null;
  await p.addInitScript(() => {
   window.__gis = {};
   window.google = { accounts: { id: {
    initialize(options) { window.__gis.callback = options.callback; },
    renderButton(el) { const button = document.createElement('button'); button.textContent = 'Google fixture'; el.replaceChildren(button); },
    prompt(callback) { callback({ isNotDisplayed: () => true }); },
   } } };
  });
  await p.route('https://accounts.google.com/**', r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await p.route('**/api/v1/auth/**', r => {
   const path = new URL(r.request().url()).pathname;
   if (path.includes('firebase')) retiredRequests.push(path);
   if (path.endsWith('/me')) return r.fulfill({ json: { user } });
   if (path.endsWith('/config')) return r.fulfill({ json: { google_ready: true, google_client_id: '123-fixture.apps.googleusercontent.com' } });
   if (path.endsWith('/google-config')) {
    writes.push([path, r.request().postDataJSON()]);
    return r.fulfill({ json: { google_ready: true, google_client_id: r.request().postDataJSON().client_id } });
   }
   if (path.endsWith('/set-password')) {
    writes.push([path, r.request().postDataJSON()]); user.has_password = true;
    return r.fulfill({ json: { ok: true } });
   }
   if (path.endsWith('/google')) {
    writes.push([path, r.request().postDataJSON()]);
    user = { id: 9901, username: 'fixture', display_name: 'Fixture legacy', email: 'fixture@example.test', has_password: true, google_linked: true };
    return r.fulfill({ json: { user } });
   }
   return r.fulfill({ status: 400, json: { detail: 'Unexpected mock request' } });
  });
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', { waitUntil: 'networkidle' });await enterWorkspace(p);
  const roles = ['warehouse','crawler','ingest','schedule','pathway','criteria','ml','settings','account'];
  const moves = new Set(), outfits = new Set(), colors = new Set();
  for (const role of roles) {
   if (role === 'account') {await p.locator('.account-chip').click();if(await p.locator('[data-page="login"]').count())await p.locator('.login-guest').click();}
   else await p.locator(`[data-nav-id="${role}"]`).click();
   if(role==='account'){await p.locator('.section-banner .account-mission-avatar').waitFor();assert.equal(await p.locator('.section-banner .account-mission').count(),1);continue;}
   const whale = p.locator('.section-banner .interactive-buddy');
   await whale.waitFor();
   assert.equal(await whale.getAttribute('data-role'), role);
   assert.equal(await whale.locator('svg[data-whale-role]').getAttribute('data-whale-role'), role);
   moves.add(await whale.locator('.buddy-whale-float').evaluate(e => getComputedStyle(e).animationName));
   outfits.add(await whale.locator('.whale-costume').innerHTML());
   colors.add(await whale.locator('linearGradient stop').first().getAttribute('stop-color'));
   await whale.getByRole('button', { name: 'Chơi với Buddy' }).click();
   assert.equal(await whale.getAttribute('data-taps'), '1');
  }
  assert.equal(moves.size, 8); assert.equal(outfits.size, 8); assert.equal(colors.size, 8);
  await p.locator('[data-nav-id="settings"]').click();
  assert.equal(await p.locator('#settings-appearance,#settings-buddy,#settings-connections,#settings-ai').count(), 4);
  assert.ok(!(await p.locator('.settings-redesign').innerText()).includes('Firebase'));
  const picker = p.getByRole('group', { name: 'Xem thử ngoại hình Buddy' });
  await picker.getByRole('button', { name: 'Nhà khoa học', exact: true }).click();
  assert.equal(await p.locator('.settings-mascot-stage').getAttribute('data-preview-role'), 'ml');
  assert.equal(await p.locator('.settings-mascot-stage .interactive-buddy').getAttribute('data-role'), 'ml');
  await p.getByRole('button', { name: 'Sáng', exact: true }).click();
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'light' && !document.documentElement.classList.contains('theme-reveal'));
  for (const theme of ['light', 'dark']) {
   await p.getByRole('button', { name: theme === 'light' ? 'Sáng' : 'Tối', exact: true }).click();
   await p.waitForTimeout(400);
   for (const width of [1440,1280,1024,768,640,390,320]) {
    await p.setViewportSize({ width, height: 1050 });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme}/${width} overflow`);
   }
  }
  await p.setViewportSize({ width: 1440, height: 1050 });
  await p.locator('.settings-owner-config summary').click();
  const gid = p.getByLabel('Google Client ID', { exact: true });
  await gid.fill('not-a-client-secret');
  await p.getByRole('button', { name: 'Lưu Google Client ID' }).click();
  assert.equal(writes.length, 0);
  await gid.fill('456-test.apps.googleusercontent.com');
  await p.getByRole('button', { name: 'Lưu Google Client ID' }).click();
  await p.waitForTimeout(100);
  assert.equal(writes.length, 1);
  assert.equal(await p.getByRole('combobox', { name: 'Nhà cung cấp AI' }).count(),0);
  assert.equal(await p.getByPlaceholder('Tên mô hình từ nhà cung cấp').count(),0);
  assert.match(await p.locator('#settings-ai').innerText(),/quản trị viên.*máy chủ/);
  const toggle = p.getByRole('switch', { name: 'Chuyển động mượt' });
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-checked'), 'false');
  assert.equal(await p.locator('.settings-mascot-stage .buddy-whale-float').evaluate(e => getComputedStyle(e).animationName), 'none');
  await p.reload({ waitUntil: 'networkidle' });await enterWorkspace(p);
  await p.locator('[data-nav-id="settings"]').click();
  assert.equal(await toggle.getAttribute('aria-checked'), 'false');
  await toggle.click();
  await p.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await p.locator('.settings-mascot-stage .buddy-whale-float').evaluate(e => getComputedStyle(e).animationName), 'none');
  user = { id: 9901, username: 'fixture', display_name: 'Fixture legacy', email: 'fixture@example.test', has_password: false, google_linked: false };
  await p.reload({ waitUntil: 'networkidle' });await enterWorkspace(p);
  await p.locator('.account-chip').click();if(await p.locator('[data-page="login"]').count())await p.locator('.login-guest').click();
  await p.locator('.account-security-section').first().locator('summary').click();
  await p.getByPlaceholder('Mật khẩu mới (≥6 ký tự)', { exact: true }).fill('fixture-new-password');
  await p.getByRole('button', { name: 'Đặt mật khẩu đăng nhập', exact: true }).click();
  await p.waitForTimeout(150);
  assert.equal(writes[1][0], '/api/v1/auth/set-password');
  assert.deepEqual(writes[1][1], { password: 'fixture-new-password' });
  const google = p.locator('.account-security-section').nth(1);
  await google.locator('summary').click();
  await google.getByRole('button', { name: 'Liên kết tài khoản Google', exact: true }).click();
  await google.getByRole('button', { name: 'Google fixture', exact: true }).waitFor();
  await p.evaluate(() => window.__gis.callback({ credential: 'fixture-verified-google-token' }));
  await p.waitForTimeout(150);
  assert.deepEqual(writes[2][1], { credential: 'fixture-verified-google-token' });
  await google.getByText('Đã liên kết:', { exact: false }).waitFor();
  assert.deepEqual(retiredRequests, []);
  assert.deepEqual(errors, []);
  console.log('PASS 9 distinct whale skins/costumes/idle animations,tap responses,settings wardrobe+themes320–1440,Google validation/save,server-managed AI status,motion persistence/reduced mode,first password+verified Google linking,no retired requests; all server writes mocked');
 } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
