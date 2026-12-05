// Workspace suites explicitly opt into guest exploration through the real UI.
// Public-entry behavior is tested separately by landing_page_test.cjs.
module.exports = async function enterWorkspace(page) {
 await page.waitForFunction(() => document.querySelector('[data-page="landing"], .account-toolbar, .buddy-login'));
 if (await page.locator('[data-page="landing"]').count()) {
  await page.locator('.landing-guest-entry').click();
 }
 await page.locator('.account-toolbar').waitFor();
};
