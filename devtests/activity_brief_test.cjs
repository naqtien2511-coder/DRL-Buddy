const enterWorkspace=require('./enter_workspace.cjs');
// UI trial regression. All writes mocked; no real records are changed.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const b = await chromium.launch();
 try {
  const p = await b.newPage({viewport:{width:1568,height:787},reducedMotion:'reduce'});
  const errors=[], writes=[];
  p.on('pageerror',e => errors.push(e.message));
  const activity = {id:999,title:'Thông báo tổ chức Seminar "Nhóm aben tự do, nhóm tự do aben, và nhóm với các điều kiện hạng"',organizer:'Khoa Toán - Tin học, HCMUS',criterion_code:'TC_5',status:'NEEDS_HUMAN_REVIEW',label:'POTENTIAL_DRL',score_range:'3–5đ',start_time:'2026-12-10 09:00',location:'Phòng E307, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, P. Chợ Quán, TP. Hồ Chí Minh)',campus:'NVC',registration_url:'https://example.test/register',url:'https://example.test/post'};
  let overview = {has_content:true,intro:'Trong Toán học, liệu nhóm aben tự do (free abelian groups) và nhóm tự do aben (abelian free groups) có phải là hai cách gọi cho cùng một khái niệm?',highlights:['Thông qua báo cáo, người tham dự sẽ có cơ hội tìm hiểu sự khác biệt giữa hai khái niệm nhóm aben tự do và nhóm tự do aben, đồng thời khám phá vai trò của các điều kiện về hạng đối với cấu trúc nhóm. Báo cáo cũng giới thiệu một số kết quả nghiên cứu nổi bật trong lĩnh vực này.'],audience:[],notes:[],source_text:'NỘI DUNG GỐC ĐẦY ĐỦ\nNhóm aben tự do và nhóm tự do aben.\nDòng cuối cần được giữ nguyên.'};
  await p.route('**/api/v1/auth/me',r => r.fulfill({json:{user:null}}));
  await p.route('**/api/v1/auth/config',r => r.fulfill({json:{google_ready:false}}));
  await p.route('**/api/v1/activities?*',r => r.fulfill({json:{items:[activity],total:1}}));
  await p.route('**/api/v1/activities/999',r => {
   if(r.request().method() === 'POST') {writes.push(r.request().postDataJSON()); return r.fulfill({json:{ok:true}});}
   return r.fulfill({json:{id:999,overview}});
  });
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  await p.getByRole('button',{name:'Kho hoạt động',exact:true}).click();
  const open = () => p.getByRole('button',{name:`Xem chi tiết ${activity.title}`,exact:true}).click();
  await open(); await p.getByRole('button',{name:'Đọc nội dung đầy đủ'}).waitFor();
  const registration = p.locator('.activity-detail-heading .detail-register-link');
  assert.equal(await registration.count(), 1);
  assert.equal(await registration.getAttribute('href'), activity.registration_url);
  assert.equal(await registration.getAttribute('target'), '_blank');
  assert.match(await registration.getAttribute('rel'), /noopener/);
  assert.equal(await p.locator('.brief-footer :is(a,button)').count(), 0);
  const checkFit = async (width,height) => {
   await p.setViewportSize({width,height}); await p.waitForTimeout(100);
   const info=await p.locator('.activity-brief-card').evaluate(el => ({top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom, height:innerHeight,scroll:scrollY}));
   console.log(width,height,info);
   assert.equal(info.scroll,0);
   const scene=await p.locator('.warehouse-detail').boundingBox();assert.ok(Math.abs(scene.y+scene.height/2-height/2)<2,'whole detail scene vertically centered');
   // Desktop default: the whole brief, Save and footer fit without scrolling.
   assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'desktop brief must not require page scrolling');
   assert.ok(info.bottom<=height-8,`complete brief fits: ${JSON.stringify(info)}`);
   assert.ok(await p.locator('.detail-facts').evaluate(e=>!['auto','scroll','hidden'].includes(getComputedStyle(e).overflowY)), 'reading content is not clipped/caged');
   for(const selector of ['.brief-fact-strip','.detail-save','.detail-register-link','.brief-footer']) {
    const box=await p.locator(selector).boundingBox(); assert.ok(box.y>=0 && box.y+box.height<=height,selector);
   }
   const cta = await registration.boundingBox();
   const title = await p.locator('.activity-detail-heading h2').boundingBox();
   const eyebrow = await p.locator('.brief-header-action .brief-eyebrow').boundingBox();
   const save = await p.locator('.detail-save').boundingBox();
   assert.ok(cta.x >= title.x + title.width, 'registration stays beside, not over, the title');
   assert.ok(cta.y >= eyebrow.y + eyebrow.height && cta.y < title.y + title.height, 'CTA below eyebrow, beside title');
   assert.ok(cta.y + cta.height < save.y, 'global registration is separate from form save');
   await p.locator('.detail-save').scrollIntoViewIfNeeded();
   const reachable=await p.locator('.detail-save').boundingBox();assert.ok(reachable.y>=0&&reachable.y+reachable.height<=height,'save reachable with natural scrolling');
   await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  for (const theme of ['dark','light']) {
   await p.evaluate(t => document.documentElement.dataset.theme=t,theme);
   for(const [w,h] of [[1568,763],[1440,900],[1366,768],[1280,720]]) await checkFit(w,h);
   await p.setViewportSize({width:1568,height:787});
   await p.screenshot({path:`/home/user/pwtest/activity-brief-${theme}.png`,fullPage:false});
  }
  assert.ok(await p.locator('.activity-marker').count());
  const full=p.getByRole('button',{name:'Đọc nội dung đầy đủ'});
  await full.click();
  const dialog=p.getByRole('dialog'); await dialog.waitFor();
  assert.equal(await p.locator('.brief-source-body p').innerText(),overview.source_text);
  await p.keyboard.press('Escape'); assert.equal(await dialog.isVisible(),false);
  assert.equal(await full.evaluate(e => e===document.activeElement),true);
  await full.click(); await p.getByRole('button',{name:'Đóng nội dung đầy đủ'}).click();
  await p.locator('.detail-address-full summary').click();
  assert.equal(await p.locator('.detail-address-full p').innerText(),activity.location);
  await p.locator('.detail-address-full summary').click();
  await p.getByLabel('Nhãn ĐRL',{exact:true}).selectOption('VERIFIED_DRL');
  await p.getByLabel('Trạng thái xác minh',{exact:true}).selectOption('VERIFIED');
  await p.locator('.activity-verification-note summary').click();await p.getByPlaceholder('Thêm ghi chú của bạn…').fill('Fixture saved note');
  await p.getByLabel('Đã tham gia').check();
  await p.getByRole('button',{name:'Lưu thay đổi',exact:true}).click(); await p.waitForTimeout(100);
  assert.deepEqual(writes[0],{label:'VERIFIED_DRL',status:'VERIFIED',note:'Fixture saved note',done:true});
  await p.getByRole('button',{name:'Quay lại danh sách'}).click();
  overview={...overview,audience:['Đối tượng: sinh viên năm 2 trở lên. Số lượng: 100 sinh viên.'],notes:['Bắt buộc tham gia đầy đủ; vắng mặt không phép sẽ không được xác nhận.'],highlights:[...overview.highlights,'Thông tin tiếp theo vẫn có trong bản đầy đủ.']};
  await open(); await full.waitFor();
  for(const [w,h] of [[1568,763],[1366,768],[1280,720]]) await checkFit(w,h);
  for(const width of [768,390,320]) {
   await p.setViewportSize({width,height:900});
   assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
   assert.ok(await registration.isVisible());
   await p.locator('.detail-save').scrollIntoViewIfNeeded(); assert.ok(await p.locator('.detail-save').isVisible());
   await full.click(); assert.ok(await dialog.isVisible()); await p.keyboard.press('Escape');
  }
  await p.screenshot({path:'/home/user/pwtest/activity-brief-mobile.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log('PASS header registration CTA,footer note only,complete default brief+Save+footer above fold,source highlights,full-source dialog/Escape/focus,full address,mobile320–768,no overflow,save unchanged (mocked)');
 } finally {await b.close();}
})().catch(e => {console.error(e);process.exit(1);});
