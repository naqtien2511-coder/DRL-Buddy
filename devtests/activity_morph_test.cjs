const enterWorkspace=require('./enter_workspace.cjs');
// Local-only shared-element motion regression: no production activity writes.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch();
 try {
  const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const errors=[], writes=[];
  page.on('pageerror',e => errors.push(e.message));
  await page.addInitScript(() => {
   localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));
   window.__morphs=[];
   const native=document.startViewTransition?.bind(document);
   window.__nativeTransition=native;
   if(native) document.startViewTransition=callback => {
    const record={direction:document.documentElement.dataset.activityMorph}; window.__morphs.push(record);
    const find=() => [...document.querySelectorAll('[style*="view-transition-name"]')].map(el=>({name:el.style.viewTransitionName,rect:el.getBoundingClientRect().toJSON()}));
    record.before=find();
    const transition=native(async()=>{await callback();record.after=find();});
    transition.ready.then(()=>{record.ready=true;record.duration=getComputedStyle(document.documentElement,'::view-transition-group(activity-morph-surface)').animationDuration;},e=>{record.error=e.message;});
    transition.finished.then(()=>record.finished=true,()=>record.finished=true);
    return transition;
   };
  });
  const items=Array.from({length:14},(_,i)=>({id:i+1,title:`Hoạt động ${i+1}: Khám phá trí tuệ nhân tạo và kỹ thuật dữ liệu cùng sinh viên HCMUS`,organizer:'Fixture HCMUS',score_range:'3–5đ',location:'Phòng E307',campus:'NVC',label:'POTENTIAL_DRL',status:'NONE',criterion_code:'TC_3',start_time:'2026-12-10 09:00',url:'https://example.test/post',registration_url:'https://example.test/register'}));
  await page.route('**/api/v1/auth/me',r=>r.fulfill({json:{user:null}}));
  await page.route('**/api/v1/auth/config',r=>r.fulfill({json:{google_ready:false}}));
  await page.route('**/api/v1/activities?*',r=>r.fulfill({json:{items,total:items.length}}));
  await page.route(/\/api\/v1\/activities\/\d+$/,r=>{
   if(r.request().method()!=='GET'){writes.push(r.request().method()); return r.fulfill({json:{ok:true}});}
   return r.fulfill({json:{overview:{has_content:true,intro:'Khám phá trí tuệ nhân tạo và kỹ thuật dữ liệu.',highlights:['Chia sẻ cơ hội việc làm và quy trình phỏng vấn.'],source_text:'Fixture nguyên văn đầy đủ.'}}});
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(page);
  await page.getByRole('button',{name:'Kho hoạt động',exact:true}).click();
  const tile=id=>page.locator(`[data-activity-id="${id}"]`);
  const back=()=>page.getByRole('button',{name:'Quay lại danh sách'}).click();
  const idle=()=>page.waitForFunction(()=>!document.documentElement.hasAttribute('data-activity-morph')&&!document.querySelector('.activity-morph-overlay'));
  await tile(8).scrollIntoViewIfNeeded();
  const startScroll=await page.evaluate(()=>scrollY);
  assert.ok(startScroll>300);
  await tile(8).click();
  await page.locator('.activity-brief-card').waitFor();
  await page.waitForFunction(()=>window.__morphs[0]?.ready || window.__morphs[0]?.error);
  let record=await page.evaluate(()=>window.__morphs[0]);
  assert.ok(record.ready,record.error);
  assert.equal(record.duration,'0.34s');
  assert.deepEqual(record.before.map(p=>p.name).sort(),['activity-morph-surface']);
  assert.deepEqual(record.after.map(p=>p.name).sort(),record.before.map(p=>p.name).sort());
  // Editorial cards may be taller than details; the transition must connect
  // two real, non-empty surfaces, not assume a particular height direction.
  const before=record.before.find(p=>p.name.endsWith('surface')).rect,after=record.after.find(p=>p.name.endsWith('surface')).rect;
  assert.ok(before.height>100&&after.height>100&&before.width>100&&after.width>100);
  assert.ok(Math.abs(after.width-before.width)>50||Math.abs(after.height-before.height)>50);
  await page.waitForTimeout(130);
  await page.screenshot({path:'/home/user/pwtest/activity-morph-mid.png'});
  await idle();
  assert.equal(await page.evaluate(()=>scrollY),0);
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H2');
  await back(); await tile(8).waitFor(); await idle();
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-startScroll)<3);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.activityId),'8');
  record=await page.evaluate(()=>window.__morphs[1]); assert.equal(record.direction,'back'); assert.ok(record.ready,record.error);
  // Keyboard navigation and rapid re-entry remain single-flight.
  const calls=await page.evaluate(()=>window.__morphs.length);
  await tile(8).focus(); await page.keyboard.press('Enter');
  await page.locator('.activity-brief-card').waitFor();
  await page.evaluate(() => document.querySelector('.warehouse-detail > button').click()); // rapid re-entry is ignored
  assert.equal(await page.evaluate(()=>window.__morphs.length),calls+1);
  await idle(); await back(); await idle();
  // Disabled settings and OS preference must bypass both snapshot and fallback.
  await page.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
  const disabledCalls=await page.evaluate(()=>window.__morphs.length);
  await tile(8).click(); await page.locator('.activity-brief-card').waitFor(); await idle();
  assert.equal(await page.evaluate(()=>window.__morphs.length),disabledCalls);
  await back(); await tile(8).waitFor();
  await page.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));dispatchEvent(new Event('settings:changed'));});
  await page.emulateMedia({reducedMotion:'reduce'});
  await tile(8).click(); await page.locator('.activity-brief-card').waitFor(); await idle();
  assert.equal(await page.evaluate(()=>window.__morphs.length),disabledCalls);
  await back(); await tile(8).waitFor();
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Geometry fallback with API deliberately unavailable; cancellation on Escape.
  await page.evaluate(()=>{document.startViewTransition=undefined;});
  await tile(8).click(); await page.locator('.activity-morph-overlay').waitFor();
  assert.equal(await page.locator('.activity-morph-overlay').getAttribute('aria-hidden'),'true');
  await page.keyboard.press('Escape'); await idle();
  await back(); await page.locator('.activity-morph-overlay').waitFor(); await idle();
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-startScroll)<3);
  // A settings change during the fallback cancels it immediately, not just
  // the next navigation; no visual clone/lock survives the preference change.
  await tile(8).click(); await page.locator('.activity-morph-overlay').waitFor();
  await page.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
  await idle(); await back(); await tile(8).waitFor();
  await page.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));dispatchEvent(new Event('settings:changed'));});
  // Mobile fallback, then navigation away during an in-flight transition.
  await page.setViewportSize({width:390,height:844});
  await tile(2).click(); await page.locator('.activity-brief-card').waitFor(); await idle();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await back(); await idle();
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(()=>{document.startViewTransition=window.__nativeTransition;});
  await tile(2).click(); await page.locator('.activity-brief-card').waitFor();
  await page.getByRole('button',{name:'Tổng quan',exact:true}).click(); await idle();
  assert.equal(await page.locator('[style*="view-transition-name: activity-morph"]').count(),0);
  assert.deepEqual(writes,[]); assert.deepEqual(errors,[]);
  console.log('PASS native clipped surface morph/crossfaded text+reverse,scroll/focus restoration,keyboard+single-flight,motion-off+OS-reduce,fallback+Escape,mobile,unmount cleanup,no writes/errors');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
