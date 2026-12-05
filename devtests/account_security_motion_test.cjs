const enterWorkspace=require('./enter_workspace.cjs');
// Local-only UI regression; all account writes mocked.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const b = await chromium.launch();
 try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const errors = [], saves = [];
  let user = { id: 991, username: 'fixture', display_name: 'Fixture Google', email: 'fixture@example.test', google_linked: true, has_password: true };
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/api/v1/auth/me', r => r.fulfill({ json: { user } }));
  await p.route('**/api/v1/auth/config', r => r.fulfill({ json: { google_ready: false, google_client_id: '' } }));
  await p.route('**/api/v1/auth/profile', r => { saves.push(r.request().postDataJSON()); user = { ...user, ...saves.at(-1) }; return r.fulfill({ json: { user } }); });
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', { waitUntil: 'networkidle' });await enterWorkspace(p);
  await p.locator('.account-chip').click();
  const basics = p.locator('.account-basics-card');
  await basics.waitFor();
  const email = basics.getByLabel('Email', { exact: true });
  assert.equal(await email.evaluate(e => e.readOnly), true);
  assert.equal(await email.getAttribute('aria-describedby'), 'account-email-lock-note');
  assert.equal(await p.locator('.account-email-field > svg').count(), 1);
  await basics.getByLabel('Tên hiển thị', { exact: true }).fill('Updated display');
  await basics.getByRole('button', { name: 'Lưu thông tin tài khoản' }).click();
  await p.waitForTimeout(100);
  assert.equal(saves[0].email, 'fixture@example.test');
  assert.equal(saves[0].display_name, 'Updated display');
  const disclosures = p.locator('.account-security-section');
  assert.equal(await disclosures.count(), 3);
  assert.equal(await p.locator('.account-security-chevron').count(), 3);
  for (const row of await disclosures.all()) {
   assert.equal(await row.locator('summary').evaluate(e => getComputedStyle(e, '::after').content), 'none');
   await row.locator('summary').focus(); await p.keyboard.press('Enter');
   assert.notEqual(await row.getAttribute('open'), null);
   assert.equal(await row.locator('.account-security-chevron').evaluate(e => getComputedStyle(e).transform), 'matrix(-1, 0, 0, -1, 0, 0)');
   await row.locator('summary').click();
  }
  const nav = p.getByRole('navigation', { name: 'Mục trong tài khoản' });
  for (const theme of ['light', 'dark']) {
   await p.evaluate(t => document.documentElement.dataset.theme = t, theme);
   for (const width of [1440,1024,768,390,320]) {
    await p.setViewportSize({ width, height: 1000 });
    for (const id of ['account-login', 'account-profile', 'account-sync']) {
     await nav.locator(`a[href="#${id}"]`).click();
     assert.equal(await nav.locator('[aria-current="location"]').getAttribute('href'), `#${id}`);
     assert.equal(await p.evaluate(() => document.activeElement.id), id);
     const link = await nav.locator(`[href="#${id}"]`).boundingBox();
     const pill = await nav.locator('.account-shortcut-indicator').boundingBox();
     assert.ok(Math.abs(link.x - pill.x) < 2 && Math.abs(link.y - pill.y) < 2 && Math.abs(link.width - pill.width) < 2);
    }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
   }
  }
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await nav.locator('a[href="#account-login"]').click(); await p.waitForTimeout(900);
  await nav.locator('a[href="#account-profile"]').click(); await p.waitForTimeout(80);
  const during = await p.evaluate(() => scrollY); await p.waitForTimeout(1000);
  assert.ok(await p.evaluate(() => scrollY) > during);
  await p.evaluate(() => { localStorage.setItem('drl_settings', JSON.stringify({pageAnim: false})); window.dispatchEvent(new Event('settings:changed')); });
  assert.equal(await nav.locator('.account-shortcut-indicator').evaluate(e => getComputedStyle(e).transitionDuration), '0s');
  user = { ...user, google_linked: false };
  await p.reload({ waitUntil: 'networkidle' });await enterWorkspace(p); await p.locator('.account-chip').click();
  await email.waitFor(); assert.equal(await email.evaluate(e => e.readOnly), false);
  await email.fill('local-edit@example.test');
  await basics.getByRole('button', { name: 'Lưu thông tin tài khoản' }).click();
  await p.waitForTimeout(100); assert.equal(saves.at(-1).email, 'local-edit@example.test');
  assert.deepEqual(errors, []);
  console.log('PASS three real rotating chevrons+keyboard,Google email readonly/name editable,local email editable,shortcut sliding pill+smooth anchors+focus+wrapped mobile,themes320–1440,motion off,no errors; all writes mocked');
 } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
