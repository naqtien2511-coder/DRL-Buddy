const enterWorkspace=require('./enter_workspace.cjs');
// Follow-up regression. All participation writes are fixtures, never real records.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1568,height:763}});
  const errors=[],unexpected=[],updates=[];p.on('pageerror',e=>errors.push(e.message));
  let done=false,fail=false,listTitle='Thông báo tổ chức Seminar về nhóm aben tự do và các điều kiện hạng';
  const activity={id:999,title:'Thông báo tổ chức Chương trình tập huấn sinh viên “Làm chủ Trí tuệ nhân tạo bằng tư duy Toán học”',organizer:'Khoa Toán – Tin học, HCMUS',criterion_code:'TC_5',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',score_range:'3–5đ',start_time:'2026-12-13 08:00',end_time:'2026-12-13 10:00',location:'Hội trường B, Khu đô thị Đại học Quốc gia',campus:'ĐHQG',registration_url:'https://example.test/register',url:'https://example.test/post'};
  const overview={has_content:true,intro:'Nhằm giúp sinh viên khai thác hiệu quả các công cụ trí tuệ nhân tạo (AI) trong học tập và nghiên cứu, đồng thời phát huy tư duy phản biện và nâng cao ý thức liêm chính học thuật, Khoa Toán – Tin học tổ chức chương trình tập huấn.',highlights:['Tìm hiểu các công cụ AI hỗ trợ học tập và nghiên cứu.','Nội dung khác trong bản đầy đủ.'],notes:['Sinh viên tham dự mang theo máy tính xách tay cá nhân để thực hành các nội dung của chương trình.'],source_text:'Toàn bộ thông tin gốc được giữ nguyên, bao gồm các yêu cầu và hướng dẫn đăng ký.'};
  await p.route('**/api/v1/**',async r=>{
   const req=r.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
   if(req.method()!=='GET'){
    if(key==='activities/999'){
     updates.push(req.postDataJSON());await new Promise(resolve=>setTimeout(resolve,180));
     if(fail)return r.fulfill({status:500,json:{detail:'Fixture save failed'}});
     done=!!req.postDataJSON().done;return r.fulfill({json:{ok:true}});
    }
    unexpected.push(key);return r.fulfill({status:403,json:{detail:'No real mutation'}});
   }
   const json=key==='auth/me'?{user:null}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{},sync_status:{count:0},stats:{n_activities:1},totals:{min:3,max:5,max_score:100},progress_rows:[]}:key==='schedule'?{items:[]}:key==='activities'?{items:[{...activity,title:listTitle,done}],total:1}:key==='activities/999'?{...activity,done,overview}:{};
   return r.fulfill({json});
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  const out=process.env.COMPACT_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
  const open=async id=>{await p.setViewportSize({width:1568,height:763});await p.locator(`[data-nav-id="${id}"]`).click();await p.locator(`[data-page="${id}"]`).waitFor();await p.waitForTimeout(400);};
  const checklist=p.locator('.quick-start-checklist');
  for(const theme of ['dark','light']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const width of [1440,1280,1024,768,390,320]){
    await p.setViewportSize({width,height:900});
    for(const li of await checklist.locator('li').all()){
     const title=await li.locator(':scope > span:nth-child(2)').boundingBox(),action=await li.locator(':scope > button').boundingBox();
     const line=await li.locator(':scope > span:nth-child(2)').evaluate(e=>parseFloat(getComputedStyle(e).lineHeight));
     assert.ok(title.height<=line+1,`checklist title one line: ${width}`);
     assert.ok(action.y>=title.y+title.height-1,`action below title: ${width}`);
    }
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
  }
  if(out){await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>document.documentElement.dataset.theme='dark');await checklist.screenshot({path:`${out}/checklist.png`});}
  await open('warehouse');
  const row=p.locator('.activity-entry').first(),toggle=p.locator('.activity-mark-done').first();
  const edge=async()=>row.evaluate(e=>({background:getComputedStyle(e).backgroundImage,ink:getComputedStyle(e).getPropertyValue('--entry-accent').trim(),pseudo:getComputedStyle(e,'::before').backgroundColor,shadow:getComputedStyle(e).boxShadow}));
  const initial=await edge();assert.equal(await row.getAttribute('data-kind'),'academic');assert.equal(initial.ink,'#7c3aed');
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   await toggle.click();assert.equal(await toggle.isDisabled(),true);await p.waitForTimeout(250);
   assert.equal(await row.getAttribute('data-done'),'true');
   assert.notEqual((await edge()).pseudo,initial.pseudo,'participated edge turns green with whole card');assert.match((await edge()).background,theme==='dark'?/21, 60, 45/:/220, 252, 231/,'whole card has green surface');
   await p.waitForTimeout(1000);
   assert.ok(!/4px 0px 0px/.test((await edge()).shadow),'no competing settled inset stripe');assert.equal(await p.locator('.activity-participation-wave').count(),0);
   await row.hover();assert.notEqual((await edge()).pseudo,initial.pseudo);
   if(out){await p.mouse.move(0,0);await row.screenshot({path:`${out}/participated-card-${theme}.png`});}
   await toggle.click();await p.waitForTimeout(250);assert.equal(await row.getAttribute('data-done'),'false');
   assert.equal((await edge()).pseudo,initial.pseudo,'one category edge while leaving');
   await p.waitForTimeout(1000);
   assert.ok(!/4px 0px 0px/.test((await edge()).shadow));assert.equal(await p.locator('.activity-participation-wave').count(),0);
  }
  fail=true;await toggle.click();await p.waitForTimeout(250);assert.equal(await row.getAttribute('data-done'),'false');fail=false;
  await p.emulateMedia({reducedMotion:'reduce'});await toggle.click();await p.waitForTimeout(250);assert.equal(await p.locator('.activity-participation-wave').count(),0);assert.notEqual((await edge()).pseudo,initial.pseudo);
  listTitle=activity.title;await open('dashboard');await open('warehouse');
  await p.locator('.activity-tile').first().click();await p.locator('.brief-insight').first().waitFor();await p.waitForTimeout(5100);
  for(const theme of ['dark','light']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const [width,height]of [[1568,763],[1440,900],[1366,768],[1280,720]]){
    await p.setViewportSize({width,height});await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(70);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),`${theme}/${width} complete detail no page scroll`);
    for(const selector of ['.detail-save','.brief-footer','.brief-fact-strip','.detail-register-link']){
     const box=await p.locator(selector).boundingBox();assert.ok(box.y>=0&&box.y+box.height<=height,`${selector}/${width} above fold`);
    }
    const back=await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).boundingBox(),dock=await p.locator('.account-toolbar').boundingBox();
    assert.ok(back.x+back.width<=dock.x,'top utility lanes do not overlap');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   if(out){await p.setViewportSize({width:1568,height:763});await p.mouse.move(0,0);await p.screenshot({path:`${out}/detail-${theme}.png`});}
  }
  await p.getByRole('button',{name:'Đọc nội dung đầy đủ'}).click();assert.equal(await p.locator('.brief-source-body p').innerText(),overview.source_text);await p.keyboard.press('Escape');
  for(const width of [1024,768,390,320]){
   await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.locator('.detail-save').scrollIntoViewIfNeeded();assert.ok(await p.locator('.detail-save').isVisible());
  }
  assert.ok(updates.every(v=>Object.keys(v).length===1&&typeof v.done==='boolean'));
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
  console.log('PASS whole green participated card + single matching edge join/leave/hover/error/reduced+real wave cleanup,checklist one-line titles+actions below320–1440,AI brief no-scroll1280x720–1568x763 light/dark,Save+footer+facts+CTA visible,utility lanes separate,full source unchanged,mobile accessible,no real writes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
