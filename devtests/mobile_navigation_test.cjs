const enterWorkspace=require('./enter_workspace.cjs');
// Local-only navigation regression. No account or activity writes may run.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try {
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
  const item={id:999,title:'Fixture mobile activity',organizer:'Fixture',score_range:'3–5đ',location:'Phòng E307',label:'POTENTIAL_DRL',status:'NONE'};
  await p.route('**/api/v1/**',r=>{
   const url=new URL(r.request().url());
   if(r.request().method()!=='GET'){writes.push(url.pathname);return r.fulfill({status:403,json:{detail:'Navigation test: writes blocked'}});}
   const path=url.pathname.split('/api/v1/')[1];
   const data=path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false,google_client_id:''}:path==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[],score_type_labels:{SELF_DECLARED:'Tự khai báo'}}:path==='activities'?{items:[item],total:1}:path==='activities/999'?{overview:{has_content:true,intro:'Nội dung minh họa.',source_text:'Nội dung gốc minh họa.'}}:null;
   return data?r.fulfill({json:data}):r.continue();
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  const nav=p.getByRole('navigation',{name:'Điều hướng trên điện thoại',exact:true});
  const menu=p.getByRole('dialog',{name:'Bạn muốn mở mục nào?',exact:true});
  const more=()=>nav.getByRole('button',{name:'Thêm mục điều hướng',exact:true}).click();
  const openPage=async id=>{await more();await p.locator(`[data-mobile-menu="${id}"]`).click();await p.locator(`[data-page="${id}"]`).waitFor();assert.equal(await menu.isVisible(),false);};
  const fit=async()=>{
   const r=await nav.boundingBox();const size=p.viewportSize();
   assert.ok(r.y+r.height<=size.height+1&&r.y+r.height>=size.height-1);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const button of await nav.getByRole('button').all()){const box=await button.boundingBox();assert.ok(box.width>=44&&box.height>=44,'44px touch target');}
  };
  assert.equal(await nav.getByRole('button').count(),5);await fit();
  await nav.getByRole('button',{name:'Tài khoản',exact:true}).click();await p.locator('.account-page').waitFor();
  await nav.getByRole('button',{name:'Trang chủ',exact:true}).click();await p.locator('[data-page="dashboard"]').waitFor();
  assert.equal(await p.locator('.account-page').count(),0);
  for(const id of ['crawler','ingest','journey','pathway','criteria','ml','settings']){
   await openPage(id);
   assert.equal(await nav.locator('[aria-current="page"]').getAttribute('data-mobile-nav'),'more');
   await nav.getByRole('button',{name:'Trang chủ',exact:true}).click();await p.locator('[data-page="dashboard"]').waitFor();
  }
  await nav.getByRole('button',{name:'Lịch học',exact:true}).click();await p.locator('[data-page="schedule"]').waitFor();
  await nav.getByRole('button',{name:'Trang chủ',exact:true}).click();await p.locator('[data-page="dashboard"]').waitFor();
  await more();await p.keyboard.press('Escape');await p.waitForTimeout(50);
  assert.equal(await menu.isVisible(),false);assert.equal(await nav.locator('[data-mobile-nav="more"]').getAttribute('aria-expanded'),'false');
  assert.equal(await nav.locator('[data-mobile-nav="more"]').evaluate(e=>e===document.activeElement),true);
  // Menu keyboard trap and blank-backdrop dismissal.
  await more();for(let i=0;i<15;i++){await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>!!document.activeElement.closest('.mobile-navigation-sheet')));}
  await p.mouse.click(5,5);assert.equal(await menu.isVisible(),false);
  // Help is accessible through More, not an overlapping floating control.
  await more();await p.getByRole('button',{name:'Mở hướng dẫn bắt đầu',exact:true}).click();
  await p.locator('.account-tutorial').waitFor();assert.equal(await menu.isVisible(),false);
  await p.keyboard.press('Escape');assert.equal(await nav.locator('[data-mobile-nav="more"]').evaluate(e=>e===document.activeElement),true);
  for(const theme of ['light','dark']){
   await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   for(const [width,height] of [[320,568],[390,844],[768,900],[1023,768]]){
    await p.setViewportSize({width,height});await fit();await more();
    assert.equal(await menu.locator('[data-mobile-menu]').count(),11);
    const box=await menu.boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
    await p.getByRole('button',{name:'Đóng menu điều hướng',exact:true}).click();
   }
   await p.setViewportSize({width:390,height:844});await nav.getByRole('button',{name:'Trang chủ',exact:true}).click();
   await p.screenshot({path:`/home/user/pwtest/mobile-navigation-${theme}.png`});
   await more();await p.screenshot({path:`/home/user/pwtest/mobile-menu-${theme}.png`});
   await p.getByRole('button',{name:'Đóng menu điều hướng',exact:true}).click();
  }
  // Controls at the end of an activity remain above the persistent bar.
  await nav.getByRole('button',{name:'Hoạt động',exact:true}).click();await p.locator('[data-activity-id="999"]').click();
  await p.locator('.activity-brief-card').waitFor();await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-activity-morph'));
  await p.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  const save=await p.locator('.detail-save').boundingBox(),bar=await nav.boundingBox();assert.ok(save.y+save.height<bar.y,'save is not covered');
  await nav.getByRole('button',{name:'Trang chủ',exact:true}).click();await p.locator('[data-page="dashboard"]').waitFor();
  // Open sheet must close when crossing into desktop, leaving no inert-page trap.
  await more();await p.setViewportSize({width:1440,height:900});await p.waitForTimeout(80);
  assert.equal(await menu.isVisible(),false);assert.equal(await nav.isVisible(),false);
  assert.ok(await p.getByRole('navigation',{name:'Điều hướng chính',exact:true}).isVisible());
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log('PASS mobile home from Account/Schedule/detail,all routes+active state,More keyboard/Escape/backdrop/help,light+dark320–1023,touch sizes,uncovered Save,desktop resize cleanup,no writes/errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
