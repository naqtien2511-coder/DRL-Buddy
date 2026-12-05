const enterWorkspace=require('./enter_workspace.cjs');
// Activity typography + maps. All writes and Google iframe requests are mocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[],writes=[],mapLoads=[];p.on('pageerror',e=>errors.push(e.message));
  const address='Phòng E307, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, P. Chợ Quán, TP. Hồ Chí Minh)';
  const item={id:995,title:'Hội thảo Công nghệ vì cộng đồng',organizer:'Khoa Công nghệ Thông tin - HCMUS',location:address,campus:'NVC',start_time:'2026-12-16 09:00',end_time:'2026-12-16 13:30',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',score_range:'3–5đ'};
  const overview={has_content:true,intro:'Sinh viên tìm hiểu công nghệ vì cộng đồng và cơ hội rèn luyện.',highlights:['Giao lưu và thực hành kỹ năng.'],audience:['Dành cho sinh viên của trường.'],notes:['Sinh viên phải tham gia đầy đủ. Vắng mặt không phép sẽ không được xác nhận tham gia. Vui lòng mang theo thẻ sinh viên.'],source_text:'Thông báo nguồn được giữ nguyên.'};
  await p.route('https://maps.google.com/**',r=>{mapLoads.push(r.request().url());return r.fulfill({contentType:'text/html',body:'<html><body>Mocked map frame. No external map requested.</body></html>'});});
  await p.route('**/api/v1/**',r=>{
   const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
   if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Writes blocked'}});}
   const data=path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='activities'?{items:[item],total:1}:path==='activities/995'?{overview}:path==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:null;
   return data?r.fulfill({json:data}):r.continue();
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
  await p.getByRole('button',{name:'Kho hoạt động',exact:true}).click();await p.locator('[data-activity-id="995"]').click();
  await p.locator('.insight-notes p').waitFor();
  assert.equal(mapLoads.length,0);assert.equal(await p.locator('.activity-map-dialog iframe').count(),0);
  const textSizes=async()=>{
   const tiny=await p.locator('.activity-brief-card').evaluate(el=>[...el.querySelectorAll('*')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().width&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<12).map(e=>({class:e.className,size:getComputedStyle(e).fontSize,text:e.textContent.slice(0,35)})));
   assert.deepEqual(tiny,[],'all visible direct text at least 12px');
  };
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const width of [1440,1366,1024,768,390,320]){
    await p.setViewportSize({width,height:900});await textSizes();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme} ${width} no overflow`);
    const secondary=theme==='dark'?'rgb(203, 213, 225)':'rgb(71, 85, 105)';
    for(const selector of ['.brief-header-copy > p','.brief-end-time'])assert.equal(await p.locator(selector).evaluate(e=>getComputedStyle(e).color),secondary);
    assert.equal(await p.locator('.brief-footer > p').evaluate(e=>getComputedStyle(e).color),theme==='dark'?'rgb(148, 163, 184)':'rgb(71, 85, 105)');
    const leading=await p.locator('.insight-notes p').evaluate(e=>parseFloat(getComputedStyle(e).lineHeight)/parseFloat(getComputedStyle(e).fontSize));assert.ok(leading>=1.8);
   }
   await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>scrollTo(0,0));
   await p.screenshot({path:`/home/user/pwtest/activity-readable-${theme}.png`});
  }
  const opener=p.getByRole('button',{name:'Xem bản đồ địa điểm',exact:true});
  const direct=p.locator('.activity-map-links > a');
  assert.equal(new URL(await direct.getAttribute('href')).searchParams.get('query'),address);
  assert.match(await direct.getAttribute('rel'),/noopener/);assert.equal(await direct.getAttribute('target'),'_blank');
  for(const width of [1440,390,320]){
   await p.setViewportSize({width,height:width===320?568:900});await opener.click();
   const dialog=p.getByRole('dialog',{name:'Bản đồ địa điểm hoạt động',exact:true});await dialog.waitFor();
   const iframe=dialog.locator('iframe');assert.equal(new URL(await iframe.getAttribute('src')).searchParams.get('q'),address);
   assert.equal(await iframe.getAttribute('referrerpolicy'),'no-referrer');
   const box=await dialog.boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=p.viewportSize().height+1);
   const directions=dialog.getByRole('link',{name:'Chỉ đường',exact:true});assert.equal(new URL(await directions.getAttribute('href')).searchParams.get('destination'),address);
   if(width===390)await p.screenshot({path:'/home/user/pwtest/activity-map-mobile.png'});
   await p.keyboard.press('Escape');assert.equal(await dialog.isVisible(),false);
   assert.equal(await iframe.count(),0,'closing unloads the external frame');
   assert.equal(await opener.evaluate(e=>document.activeElement===e),true);
  }
  await opener.click();await p.getByRole('button',{name:'Đóng bản đồ',exact:true}).click();
  assert.equal(await p.getByRole('dialog',{name:'Bản đồ địa điểm hoạt động',exact:true}).isVisible(),false);
  assert.equal(await p.getByPlaceholder('Thêm ghi chú của bạn…').inputValue(),'');
  assert.ok(mapLoads.length>0);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log('PASS minimum12px light/dark320–1440,secondary contrast,warning leading,unchanged source+forms,literal Maps/search/directions,opt-in iframe+unload,modal bounds/Escape/return focus,no real external requests/writes/errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
