const enterWorkspace=require('./enter_workspace.cjs');
// Local-only, all writes intercepted. Outside clicks must never discard silently.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try {
  const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
  const item={id:999,title:'Fixture activity outside-click',organizer:'Fixture',score_range:'3–5đ',location:'Phòng E307',label:'POTENTIAL_DRL',status:'NONE'};
  let holdSave=null;
  await p.route('**/api/v1/auth/me',r=>r.fulfill({json:{user:null}}));
  await p.route('**/api/v1/auth/config',r=>r.fulfill({json:{google_ready:false}}));
  await p.route('**/api/v1/activities?*',r=>r.fulfill({json:{items:[item],total:1}}));
  await p.route('**/api/v1/activities/999',async r=>{
   if(r.request().method()==='POST'){writes.push(r.request().postDataJSON());if(holdSave) await holdSave;return r.fulfill({json:{ok:true}});}
   return r.fulfill({json:{overview:{has_content:true,intro:'Đây là nội dung minh họa để kiểm tra thao tác chọn văn bản và kéo chuột.',source_text:'Nội dung nguyên văn vẫn đọc được trong cửa sổ riêng.'}}});
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  await p.getByRole('button',{name:'Kho hoạt động',exact:true}).click();
  const idle=()=>p.waitForFunction(()=>!document.documentElement.hasAttribute('data-activity-morph'));
  const open=async()=>{await p.locator('[data-activity-id="999"]').click();await p.locator('.activity-brief-card').waitFor();await idle();};
  const blank=()=>p.mouse.click(285,820);
  await open();
  await p.locator('.activity-detail-heading h2').click();assert.equal(await p.locator('.activity-brief-card').count(),1);
  // A drag beginning inside content and ending in the margin is not a dismissal.
  const intro=await p.locator('.activity-overview-intro').boundingBox();
  await p.mouse.move(intro.x+5,intro.y+10);await p.mouse.down();await p.mouse.move(285,820,{steps:6});await p.mouse.up();
  assert.equal(await p.locator('.activity-brief-card').count(),1);
  await p.evaluate(()=>getSelection().removeAllRanges());
  await p.getByRole('button',{name:'Đọc nội dung đầy đủ'}).click();
  await blank();assert.equal(await p.locator('.activity-brief-card').count(),1);
  if(await p.locator('.brief-source-dialog').isVisible()) await p.keyboard.press('Escape');
  await blank();await p.locator('[data-activity-id="999"]').waitFor();await idle();
  // Dirty notes: cancel/Escape preserve edits; explicit discard exits.
  await open();await p.locator('.activity-admin-fields > summary').click();await p.locator('.activity-verification-note summary').click();await p.getByPlaceholder('Thêm ghi chú của bạn…').fill('Giữ ghi chú này');await blank();
  const dialog=p.getByRole('dialog',{name:'Bỏ thay đổi chưa lưu?'});await dialog.waitFor();
  const box=await dialog.boundingBox();assert.ok(box.y>100 && box.y+box.height<900,'centered confirm');
  await p.getByRole('button',{name:'Tiếp tục chỉnh sửa',exact:true}).click();
  assert.equal(await p.getByPlaceholder('Thêm ghi chú của bạn…').inputValue(),'Giữ ghi chú này');
  await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).click();await dialog.waitFor();await p.keyboard.press('Escape');
  assert.equal(await p.getByPlaceholder('Thêm ghi chú của bạn…').inputValue(),'Giữ ghi chú này');
  await blank();await p.getByRole('button',{name:'Bỏ thay đổi và quay lại',exact:true}).click();
  await p.locator('[data-activity-id="999"]').waitFor();await idle();assert.deepEqual(writes,[]);
  // Clicking margins while a save is pending must not unmount its form.
  await open();await p.locator('.activity-admin-fields > summary').click();await p.locator('.activity-verification-note summary').click();await p.getByPlaceholder('Thêm ghi chú của bạn…').fill('Đã lưu');
  let release;holdSave=new Promise(resolve=>release=resolve);
  await p.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();await p.waitForTimeout(60);await blank();
  assert.equal(await p.locator('.activity-brief-card').count(),1);assert.equal(await dialog.isVisible(),false);
  release();await p.getByRole('button',{name:'Lưu thay đổi',exact:true}).waitFor();holdSave=null;
  await blank();await p.locator('[data-activity-id="999"]').waitFor();await idle();
  assert.equal(writes.length,1);
  // Navigation controls outside main do their own job, not a blank-close action.
  await open();await p.locator('.account-chip').click();await p.locator('[data-page="login"]').waitFor();
  assert.equal(await p.locator('.activity-exit-dialog').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS blank-click reverse morph,inside-click+drag+modal exclusions,unsaved cancel/Escape/discard,pending/successful save protection,toolbar navigation,no unintended writes');
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
