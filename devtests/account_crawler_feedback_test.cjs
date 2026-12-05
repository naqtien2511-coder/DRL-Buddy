const enterWorkspace=require('./enter_workspace.cjs');
// Local-only regression. All maintenance writes are intercepted, never executed.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const b = await chromium.launch();
 try {
  const p = await b.newPage({ viewport: {width:1440,height:900}, reducedMotion:'reduce' });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.route('**/api/v1/auth/me', r => r.fulfill({json:{user:null}}));
  await p.route('**/api/v1/auth/config', r => r.fulfill({json:{google_ready:true,google_client_id:'fixture'}}));
  await p.route('https://accounts.google.com/**', r => r.fulfill({body:'',contentType:'application/javascript'}));
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241', {waitUntil:'networkidle'});await enterWorkspace(p);
  await p.locator('.account-chip').click();if(await p.locator('[data-page="login"]').count())await p.locator('.login-guest').click();
  const nav = p.getByRole('navigation',{name:'Mục trong tài khoản'});
  for (const width of [1440,390]) {
   await p.setViewportSize({width,height:900});
   await nav.locator('[href="#account-sync"]').click(); await p.waitForTimeout(300);
   assert.equal(await nav.locator('[aria-current]').getAttribute('href'),'#account-sync');
   await p.evaluate(() => scrollTo({top:0,behavior:'instant'})); await p.waitForTimeout(120);
   assert.equal(await nav.locator('[aria-current]').getAttribute('href'),'#account-profile');
   await p.evaluate(() => document.getElementById('account-profile').scrollIntoView({behavior:'instant'})); await p.waitForTimeout(120);
   assert.equal(await nav.locator('[aria-current]').getAttribute('href'),'#account-profile');
   if (width === 390) {
    await p.evaluate(() => document.getElementById('account-sync').scrollIntoView({behavior:'instant'})); await p.waitForTimeout(120);
    assert.equal(await nav.locator('[aria-current]').getAttribute('href'),'#account-sync');
   }
  }
  await p.setViewportSize({width:1440,height:900});
  let failReload = false, failPurge = false, deleted = 0, merged = 0;
  await p.route('**/api/v1/crawler/sources', r => failReload ? r.fulfill({status:503,json:{detail:'fixture load failure'}}) : r.fulfill({json:{sources:[{id:1,name:'Fixture source',source_type:'school'}],supported_sources:[{key:'school',name:'School'},{key:'second',name:'Second'}],duplicates:0,stats:{n_posts:3}}}));
  await p.route('**/api/v1/crawler/health', r => r.fulfill({json:{items:[{Nguồn:'JSON good',HTTP:200,json_readable:true},{Nguồn:'Invalid JSON',HTTP:200,json_readable:false},{Nguồn:'Offline',HTTP:503}]}}));
  await p.route('**/api/v1/activities/purge', r => failPurge ? r.fulfill({status:500,json:{detail:'fixture purge failure'}}) : r.fulfill({json:{ok:true,result:{deleted}}}));
  await p.route('**/api/v1/activities/merge', r => r.fulfill({json:{ok:true,result:{groups_merged:merged ? 2 : 0,rows_deleted:merged}}}));
  await p.getByRole('button',{name:'Thu thập tự động',exact:true}).click();
  const status = p.locator('.buddy-toast-slot[data-state="open"] .buddy-toast-message').last();
  const clearToasts=async()=>{for(const close of await p.locator('.buddy-toast-close').all())await close.click();await p.waitForTimeout(40);};
  await p.locator('.crawler-scope-hint').waitFor();
  assert.match(await p.locator('.crawler-scope-hint').innerText(),/2 nguồn mặc định.*1 nguồn đã lưu/);
  await p.getByRole('button',{name:'Kiểm tra nguồn',exact:true}).click();
  await p.waitForTimeout(120);
  assert.match(await status.innerText(),/2\/3.*1 nguồn lỗi.*1 nguồn đọc được JSON.*1 nguồn chưa đọc được JSON/);
  assert.equal(await status.locator('..').locator('..').getAttribute('data-toast-type'),'info');
  assert.equal(await p.locator('.crawler-action-status').count(),0);await clearToasts();
  for (const n of [0,8]) {
   deleted = n;
   await p.getByRole('button',{name:'Dọn bài hết hạn',exact:true}).click(); await p.waitForTimeout(120);
   assert.match(await status.innerText(),new RegExp(`xóa ${n} hoạt động`));await clearToasts();
  }
  for (const n of [0,5]) {
   merged = n;
   await p.getByRole('button',{name:'Gộp bài trùng',exact:true}).click(); await p.waitForTimeout(120);
   assert.match(await status.innerText(),new RegExp(`xóa ${n} bản ghi`));await clearToasts();
  }
  await p.getByRole('button',{name:'Tải lại',exact:true}).click(); await p.waitForTimeout(120);
  assert.match(await status.innerText(),/lúc \d{2}:\d{2}/);await clearToasts();
  failReload = true;
  await p.getByRole('button',{name:'Tải lại',exact:true}).click(); await p.waitForTimeout(120);
  assert.match(await status.innerText(),/fixture load failure/);await clearToasts();
  failPurge = true;
  await p.getByRole('button',{name:'Dọn bài hết hạn',exact:true}).click(); await p.waitForTimeout(120);
  assert.match(await status.innerText(),/fixture purge failure/);
  assert.equal(await status.locator('..').locator('..').getAttribute('data-toast-type'),'err');await clearToasts();
  const fullAddress = 'Phòng E307, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, P. Chợ Quán, TP. Hồ Chí Minh)';
  await p.route('**/api/v1/activities?*', r => r.fulfill({json:{items:[{id:999,title:'Fixture activity',location:fullAddress,campus:'NVC',label:'POTENTIAL_DRL',status:'NONE'}],total:1}}));
  await p.route('**/api/v1/activities/999', r => r.fulfill({json:{id:999,overview:{has_content:false}}}));
  await p.getByRole('button',{name:'Kho hoạt động',exact:true}).click();
  await p.getByRole('button',{name:'Xem chi tiết Fixture activity',exact:true}).click();
  assert.equal(await p.locator('.detail-campus-badge').innerText(),'Cơ sở NVC');
  const address = p.locator('.detail-address-full');
  assert.equal(await address.locator('p').isVisible(),false);
  await address.locator('summary').click();
  assert.equal(await address.locator('p').innerText(),fullAddress);
  for (const width of [1440,390]) {
   await p.setViewportSize({width,height:900});
   assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await p.waitForTimeout(4000); // let short-lived action toasts clear before the screenshot
  await address.locator('summary').click();
  await p.screenshot({path:'/home/user/pwtest/activity-location-compact.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log('PASS desktop/mobile manual Account scrollspy,local chevron,dynamic source scope,partial health,zero/nonzero purge+merge,reload local time and errors; maintenance mocked');
 } finally { await b.close(); }
})().catch(e => {console.error(e);process.exit(1);});
