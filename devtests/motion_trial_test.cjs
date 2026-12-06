const enterWorkspace=require('./enter_workspace.cjs');
// Run against a local build, never production: BASE_URL=http://127.0.0.1:20241
// Install playwright-core + Chromium, or set PLAYWRIGHT_MODULE to its absolute path.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:20241';
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
    const errors = [], writes = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/v1/**', route => {
      if (!['GET', 'HEAD'].includes(route.request().method())) {
        writes.push(route.request().url());
        return route.fulfill({ status: 403, json: { detail: 'Motion tests must not write data' } });
      }
      return route.continue();
    });
    await page.goto(base, { waitUntil: 'networkidle' });await enterWorkspace(page);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('drl_buddy_bubble_entrance_v2')), '1');
    if (await page.locator('.bubble-entrance').count()) {
      assert.equal(await page.locator('.bubble-entrance').evaluate(e => getComputedStyle(e).pointerEvents), 'none');
      await page.evaluate(() => document.querySelector('[aria-label="Bỏ qua hiệu ứng bong bóng"]')?.click());
    }
    assert.equal(await page.locator('[data-buddy-motion]').getAttribute('data-buddy-motion'), 'on');
    const tabs = ['dashboard', 'crawler', 'ingest', 'warehouse', 'schedule', 'pathway', 'criteria', 'ml', 'settings', 'account'];
    for (const theme of ['light', 'dark']) {
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      for (const id of tabs) {
        await page.setViewportSize({ width: 1440, height: 1050 });
        if (id === 'account') {await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();}
        else await page.locator(`[data-nav-id="${id}"]`).click();
        await page.locator(`[data-page="${id}"]`).waitFor();
        await page.waitForTimeout(400);
        if (id !== 'dashboard') {
          const motion = await page.locator('.ui-hero-whale').evaluate(e => getComputedStyle(e).animationName);
          assert.equal(motion, id==='account'?'none':'buddy-hello');
        }
        for (const width of [1440, 768, 390, 320]) {
          await page.setViewportSize({ width, height: 1050 });
          await page.mouse.move(0, 0);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id}/${theme}/${width}`);
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 1050 });
    await page.locator('[data-nav-id="settings"]').click();
    const toggle = page.getByRole('switch', { name: 'Chuyển động mượt' });
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-checked'), 'false');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('[data-buddy-motion]').getAttribute('data-buddy-motion'), 'off');
    await page.locator('.theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme-reveal'), null);
    const activeAnimations = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || 'WAAPI'));
    assert.deepEqual(await activeAnimations(), []);
    await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();
    await page.locator('.profile-card:not(.profile-is-loading) .profile-fields').waitFor();
    const actual = await page.locator('.score-fill').evaluate(e => parseFloat(e.style.width));
    const expected = await page.getByRole('progressbar', { name: 'Hoàn thành mục tiêu điểm' }).getAttribute('aria-valuenow');
    assert.equal(actual, Number(expected));
    await page.reload({ waitUntil: 'networkidle' });await enterWorkspace(page);
    assert.equal(await page.locator('[data-buddy-motion]').getAttribute('data-buddy-motion'), 'off');
    await page.locator('[data-nav-id="settings"]').click();
    await toggle.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();
    await page.locator('.profile-card:not(.profile-is-loading) .profile-fields').waitFor();
    await page.waitForTimeout(100);
    assert.deepEqual(await activeAnimations(), []);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('[data-nav-id="settings"]').click();
    const heroAnimation = await page.locator('.ui-hero-whale').evaluate(e => getComputedStyle(e).animationName);
    assert.equal(heroAnimation, 'buddy-hello');
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log('PASS 10 pages/light+dark/320–1440, no blocking entrance, shared hero motion, settings off persists, theme+score respect motion off, OS reduced motion authoritative, no runtime errors or data writes');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
