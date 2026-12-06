const enterWorkspace=require('./enter_workspace.cjs');
// Local UI regression: PLAYWRIGHT_MODULE=/path/to/playwright-core node devtests/section_banners_test.cjs
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const errors = [], writes = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/api/v1/**', r => {
      if (!['GET', 'HEAD'].includes(r.request().method())) {
        writes.push(r.request().url());
        return r.fulfill({ status: 403, json: { detail: 'Visual regression must not write data' } });
      }
      return r.continue();
    });
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', { waitUntil: 'networkidle' });await enterWorkspace(page);
    const tabs = ['warehouse', 'crawler', 'ingest', 'schedule', 'pathway', 'criteria', 'ml', 'settings', 'account'];
    for (const theme of ['light', 'dark']) {
      await page.evaluate(t => document.documentElement.dataset.theme = t, theme);
      const colors = new Set(), artwork = new Set();
      for (const id of tabs) {
        await page.setViewportSize({ width: 1440, height: 1000 });
        if (id === 'account') {await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();}
        else await page.locator(`[data-nav-id="${id}"]`).click();
        const banner = page.locator('.section-banner');
        await banner.waitFor();
        assert.equal(await banner.getAttribute('data-banner'), id);
        if(id==='account'){assert.equal(await banner.locator('.account-mission').count(),1);assert.equal(await banner.locator('.character-avatar').count(),1);}else assert.equal(await banner.locator('[data-banner-scene]').getAttribute('data-banner-scene'), id);
        colors.add(await banner.evaluate(e => getComputedStyle(e).backgroundImage));
        artwork.add(await banner.locator(id==='account'?'.character-avatar':'.banner-scene-props').innerHTML());
        assert.equal(await page.locator('main h1').count(), 1);
        {
          assert.equal(await banner.locator('.banner-title-row .ui-hero-icon').count(), 1);
          assert.equal(await banner.locator('.banner-title-row h1').count(), 1);
          const subtitle = await banner.locator('.page-subtitle').evaluate(e => ({ size: getComputedStyle(e).fontSize, color: getComputedStyle(e).color }));
          assert.equal(subtitle.size, '15px');
          assert.equal(subtitle.color, theme === 'dark' ? 'rgb(226, 232, 240)' : 'rgb(51, 65, 85)');
          assert.equal(await banner.locator('.banner-eyebrow').evaluate(e => getComputedStyle(e).borderRadius), '999px');
          if (id === 'criteria') assert.equal(await banner.locator('.banner-eyebrow').evaluate(e => getComputedStyle(e).color), theme === 'dark' ? 'rgb(199, 210, 254)' : 'rgb(67, 56, 202)');
          if (id === 'criteria' && theme === 'light') assert.equal(await page.locator('.ui-stat-label').first().evaluate(e => getComputedStyle(e).color), 'rgb(71, 85, 105)');
        }
        for (const width of [1440, 1024, 768, 640, 480, 390, 320]) {
          await page.setViewportSize({ width, height: 1000 });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme}/${id}/${width} overflow`);
          const title = await banner.locator('h1').boundingBox();
          const art = await banner.locator('.ui-hero-whale').boundingBox();
          assert.ok(title.y + title.height <= art.y || art.y + art.height <= title.y || title.x + title.width <= art.x || art.x + art.width <= title.x, `${theme}/${id}/${width} title-art overlap`);
          assert.ok(await banner.locator('.page-subtitle').evaluate(e => e.scrollHeight <= e.clientHeight + 1), `${id} clipped subtitle`);
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        if(id==='account'){await banner.locator('.account-mission-avatar').click();await page.locator('.character-editor').waitFor();await page.keyboard.press('Escape');continue;}
        const buddy = banner.getByRole('button', { name: 'Chơi với Buddy' });
        await buddy.click();
        assert.equal(await banner.locator('.interactive-buddy').getAttribute('data-taps'), '1');
        assert.equal(await banner.locator('.buddy-pop-burst').count(), 0);
      }
      assert.equal(colors.size, 9, 'Every banner has a distinct palette');
      assert.equal(artwork.size, 9, 'Every banner has distinct original scene artwork');
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('[data-nav-id="dashboard"]').click();
    await page.locator('.dashboard-hero').waitFor();
    assert.equal(await page.locator('.mockup-kpi').count(), 4);
    assert.equal(await page.locator('.section-banner').count(), 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('[data-nav-id="warehouse"]').click();
    assert.equal(await page.locator('.banner-scene-props').evaluate(e => getComputedStyle(e).animationName), 'banner-props-arrive');
    await page.locator('[data-nav-id="settings"]').click();
    const toggle = page.getByRole('switch', { name: 'Chuyển động mượt' });
    if (await toggle.getAttribute('aria-checked') === 'true') await toggle.click();
    await page.locator('[data-nav-id="warehouse"]').click();
    assert.equal(await page.locator('.banner-scene-props').evaluate(e => getComputedStyle(e).animationName), 'none');
    assert.deepEqual(writes, []);
    assert.deepEqual(errors, []);
    console.log('PASS nine distinct banner palettes+scenes, light/dark320–1440, no title-art overlap/clipped subtitles, interactive whales, reduced/settings-off motion, dashboard4KPIs, no runtime errors/writes');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
