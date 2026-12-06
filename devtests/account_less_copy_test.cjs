// Shorter default surface, larger type, actual controls with synthetic mutations.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const writes=[],errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false})));
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{const q=r.request(),k=new URL(q.url()).pathname.split('/api/v1/')[1];
  if(k==='crawler/bootstrap')return r.fulfill({json:{ok:true,started:false}});
  if(q.method()!=='GET'){writes.push({k,body:q.postDataJSON()});return r.fulfill({json:{ok:true}});}
  return r.fulfill({json:k==='auth/me'?{user:{id:980,username:'fixture',display_name:'Bạn kiểm thử',google_linked:true}}:k==='auth/config'?{google_ready:false}:k==='dashboard'?{profile:{student_id:'00000002',semester:'HK1_2026_2027',target_score:90},score_type_labels:{SELF_DECLARED:'Tự khai chưa xác minh'},sync_status:{count:0},stats:{},totals:{},progress_rows:[]}:k==='activities'?{items:[],total:0}:{}});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.account-chip').click();await p.locator('.profile-card[aria-busy="false"]').waitFor();
 assert.equal(await p.locator('.sync-manual-entry').getAttribute('open'),null);assert.equal(await p.locator('.account-form-help').getAttribute('open'),null);
 assert.equal(await p.locator('#sync-json').isVisible(),false);assert.equal(await p.locator('.sync-json-guide').isVisible(),false);
 assert.equal(await p.locator('.account-data-heading > p').count(),0);assert.equal(await p.locator('.account-mission-steps small').count(),0);
 await p.getByRole('button',{name:'Dùng tên Google: Bạn kiểm thử'}).click();assert.equal(await p.getByRole('textbox',{name:'Họ và tên',exact:true}).inputValue(),'Bạn kiểm thử');
 for(const theme of ['light','dark'])for(const width of [1440,1100,768,390,320]){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.setViewportSize({width,height:1000});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width} no overflow`);
  for(const sel of ['.profile-card .fld','.sync-file-action','.sync-guide-quick','.account-mission-owner','.account-security-jump']){const size=await p.locator(sel).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));assert.ok(size>=(sel==='.account-mission-owner'?13:14),sel);}
  for(const sel of ['.account-mission-owner','.sync-storage-note','.sync-auto-note'])assert.equal(await p.locator(sel).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)),13,`${sel} secondary scale`);
  if(width===390||width===1440){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`/home/user/previews/Buddy-account-simplified-${theme}-${width}.png`,fullPage:true});}
 }
 await p.setViewportSize({width:1440,height:1000});
 await p.locator('.sync-manual-entry > summary').click();await p.locator('#sync-json').fill('{"sync_source":"hcmus"}');assert.equal(await p.locator('.sync-submit').isEnabled(),true);
 await p.locator('.sync-manual-entry > summary').click();await p.locator('.sync-manual-entry > summary').click();assert.equal(await p.locator('#sync-json').inputValue(),'{"sync_source":"hcmus"}');
 await p.locator('.sync-guide-quick').click();await p.getByRole('button',{name:'Xem video hướng dẫn lấy file JSON',exact:true}).waitFor();
 await p.locator('.profile-save').click();await p.waitForFunction(()=>document.querySelector('.buddy-toast'));
 assert.equal(writes.length,1);assert.equal(writes[0].k,'profile');assert.equal(writes[0].body.full_name,'Bạn kiểm thử');assert.equal(writes[0].body.student_id,'00000002');assert.deepEqual(errors,[]);
 console.log('PASS less duplicate copy, closed manualJSON/help, notes13px with unchanged controls, Google suggestion+synthetic profile save, help video, manual text retained, light/dark320–1440 no overflow/errors/live writes');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
