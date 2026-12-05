const enterWorkspace=require('./enter_workspace.cjs');
// Local-only: PLAYWRIGHT_MODULE=/path/to/playwright-core node devtests/settings_scrollspy_test.cjs
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const b = await chromium.launch();
 try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce' });
  const errors = [], writes = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/api/v1/**', r => {
   if (!['GET', 'HEAD'].includes(r.request().method())) { writes.push(r.request().url()); return r.fulfill({ status: 403, json: { detail: 'No test writes' } }); }
   return r.continue();
  });
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', { waitUntil: 'networkidle' });await enterWorkspace(p);
  await p.locator('[data-nav-id="settings"]').click();
  const nav = p.getByRole('navigation', { name: 'Nhóm cài đặt' });
  const expectCurrent = id => p.waitForFunction(id => {
   const links = document.querySelectorAll('.settings-rail a[aria-current="location"]');
   return links.length === 1 && links[0].getAttribute('href') === `#settings-${id}`;
  }, id);
  await expectCurrent('appearance');
  for (const theme of ['light', 'dark']) {
   await p.evaluate(t => document.documentElement.dataset.theme = t, theme);
   for (const width of [1440,1280,1024,768,640,390,320]) {
    await p.setViewportSize({ width, height: 1050 });
    for (const id of ['appearance','buddy','connections','ai']) {
     await p.evaluate(id => {
      const el = document.getElementById(`settings-${id}`);
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY - Math.min(160, innerHeight * .25) + 8);
     }, id);
     await expectCurrent(id);
    }
    await p.evaluate(() => window.scrollTo(0, 0));
    await expectCurrent('appearance');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme}/${width} overflow`);
    const grid = await p.locator('.settings-role-picker').evaluate(e => ({
     columns: getComputedStyle(e).gridTemplateColumns.split(' ').length,
     count: e.querySelectorAll('button').length,
     rows: new Set([...e.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size,
    }));
    assert.deepEqual(grid, { columns: 3, count: 9, rows: 3 });
   }
  }
  await p.setViewportSize({ width: 1440, height: 1050 });
  for (const id of ['buddy','connections','ai','appearance']) {
   await nav.locator(`a[href="#settings-${id}"]`).click();
   await expectCurrent(id);
  }
  const ai = nav.locator('a[href="#settings-ai"]');
  await ai.focus(); await p.keyboard.press('Enter'); await expectCurrent('ai');
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await expectCurrent('ai');
  await nav.locator('a[href="#settings-connections"]').click(); await expectCurrent('connections');
  await p.locator('.settings-owner-config summary').click(); await expectCurrent('connections');
  await p.locator('.settings-owner-config summary').click();
  await p.evaluate(() => scrollTo(0, 0)); await expectCurrent('appearance');
  const css = await nav.locator('[aria-current="location"]').evaluate(e => ({ border: getComputedStyle(e).borderLeftWidth, color: getComputedStyle(e).color }));
  assert.equal(css.border, '2px'); assert.equal(css.color, 'rgb(94, 234, 212)');
  await p.locator('[data-nav-id="warehouse"]').click();
  await p.locator('[data-nav-id="settings"]').click();
  await expectCurrent('appearance');
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await nav.locator('a[href="#settings-ai"]').click();
  await expectCurrent('ai');
  await p.waitForTimeout(80);
  const during = await p.evaluate(() => scrollY);
  await p.waitForTimeout(1000);
  assert.ok(await p.evaluate(() => scrollY) > during, 'Smooth scroll advances over multiple frames');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'settings-ai');
  assert.equal(await p.evaluate(() => location.hash), '#settings-ai');
  assert.deepEqual(writes, []); assert.deepEqual(errors, []);
  console.log('PASS scrollspy four sections,manual scroll/native links/keyboard/bottom/resize/disclosure changes/remount,3x3 wardrobe,light+dark320–1440,no writes/errors');
 } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
