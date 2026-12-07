// Browser fixture only. No personal addresses or database writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const context=await b.newContext({viewport:{width:1440,height:1100},reducedMotion:'reduce',acceptDownloads:true});
 const p=await context.newPage(),errors=[],writes=[],requests=[],optimizations=[];
 const home='123 Đường Thử Nghiệm, TP.HCM';
 const item={id:9001,title:'Workshop kỹ năng · Hành trình thử nghiệm',location:'Etown 5, 364 Cộng Hòa, TP.HCM',start_time:'2026-12-09T14:00:00',end_time:'2026-12-09T16:00:00',campus:'Khác',source_name:'Nguồn kiểm thử',preview:'Nội dung hoạt động minh họa trong bộ kiểm thử, không ghi vào dữ liệu thật.',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',scoring:{known:true,min:5,max:5,criterion_number:3},done:false};
 const second={...item,id:9002,title:'Seminar khác để kiểm tra chuyển trang',location:'227 Nguyễn Văn Cừ, TP.HCM'};
 let scheduleFail=false;
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push({url:r.url(),body:r.postData()||''}));
 await p.addInitScript(()=>{sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');localStorage.setItem('drl_settings',JSON.stringify({theme:'light',pageAnim:false,introSound:false}));});
 await p.route('**/api/v1/**',r=>{
  const req=r.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
  if(req.method()==='POST'&&key==='roadmap/optimize'){optimizations.push(req.postDataJSON());return r.fulfill({json:{net_selection:{n:1,activities:[item]},route:[item],excluded_conflicts:[],excluded_missing:[]}});}
  if(req.method()!=='GET'){writes.push(key);return r.fulfill({status:403,json:{detail:'No fixture writes allowed'}});}
  if(key==='schedule'&&scheduleFail)return r.fulfill({status:503,json:{detail:'Fixture offline schedule'}});
  return r.fulfill({json:key==='auth/me'?{user:{id:999,display_name:'Fixture'}}:key==='activities'?{items:[item,second],total:2}:key==='activities/9001'?{overview:{intro:item.preview,has_content:true}}:key==='schedule'?{items:[{id:1,course_name:'Môn học thử',day_of_week:'WED',start_time:'10:30',end_time:'11:00'}]}:key==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:key==='schedule/week'?{events:[],week_start:'2026-12-07'}:{items:[]}});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
 await p.locator('[data-nav-id="journey"]').click();await p.locator('.journey-form').waitFor();
 assert.equal(await p.getByLabel('Cơ sở trường').inputValue(),'NVC');
 assert.equal(await p.locator('.journey-modes [aria-pressed=true]').count(),0);
 await p.getByRole('button',{name:'Lập hành trình',exact:true}).click();
 await p.locator('#journey-home-error').waitFor();
 assert.equal(await p.locator('#journey-home').evaluate(el=>el===document.activeElement),true);
 await p.getByLabel('Điểm xuất phát',{exact:true}).fill(home);
 await p.getByLabel('Chọn hoạt động',{exact:true}).selectOption('9001');
 await p.getByRole('button',{name:'Xe máy',exact:true}).click();
 assert.equal(await p.locator('.journey-leg-links a').count(),0,'no external directions links before consent');
 await p.getByRole('checkbox').check();
 const from=new URL(await p.locator('.journey-leg-links a').first().getAttribute('href'));
 assert.equal(from.searchParams.get('origin'),home);assert.equal(from.searchParams.get('travelmode'),'two-wheeler');
 await p.getByLabel('Nhà → Trường (phút)',{exact:true}).fill('30');
 await p.getByLabel('Trường → Sự kiện (phút)',{exact:true}).fill('40');
 await p.getByLabel('Ở trường bao lâu? (phút)',{exact:true}).fill('120');
 await p.getByRole('button',{name:'Lập hành trình',exact:true}).click();
 assert.equal(await p.locator('.journey-departure strong').innerText(),'10:35');
 await p.locator('.journey-schedule-check').filter({hasText:'1 xung đột'}).waitFor();
 assert.equal(await p.getByRole('link',{name:'Mở cả hành trình'}).count(),1);
 await p.getByLabel('Nhà → Trường (phút)',{exact:true}).fill('45');
 assert.equal(await p.getByRole('button',{name:'Tải nhắc lịch (.ics)'}).isDisabled(),true);
 await p.locator('.journey-inline-warning').filter({hasText:'Thông tin đã đổi'}).waitFor();
 await p.getByRole('button',{name:'Lập hành trình',exact:true}).click();assert.equal(await p.locator('.journey-departure strong').innerText(),'10:20');
 const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Tải nhắc lịch (.ics)'}).click()]);
 const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const ics=Buffer.concat(chunks).toString();assert.match(ics,/BEGIN:VCALENDAR/);assert.ok(!ics.includes(home));
 assert.equal(await p.evaluate(()=>localStorage.getItem('drl_journey_v1:user:999')),null,'no implicit persistence');
 await p.getByRole('button',{name:'Nhớ trên thiết bị',exact:true}).click();
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('drl_journey_v1:user:999')).home),home);
 await p.locator('[data-nav-id="schedule"]').click();await p.locator('.journey-calendar-shortcut').waitFor();await p.getByRole('button',{name:'Lên hành trình'}).click();
 assert.equal(await p.locator('#journey-home').inputValue(),home);assert.equal(await p.locator('.journey-departure strong').innerText(),'10:20');
 assert.equal(await p.getByRole('checkbox').isChecked(),false,'maps permission resets on page leave');
 await p.getByRole('button',{name:'Công cộng',exact:true}).click();await p.getByRole('checkbox').check();await p.getByRole('button',{name:'Lập hành trình',exact:true}).click();
 assert.equal(await p.getByRole('link',{name:'Mở cả hành trình'}).count(),0);assert.equal(await p.getByRole('link',{name:'Mở chặng đầu'}).count(),1);
 assert.equal(await p.locator('.journey-board .journey-scene').count(),1,'one scene after consecutive replans');
 // Visual/layout QA across both themes and all important breakpoints.
 const dir='/home/user/.cache/journey-qa';fs.mkdirSync(dir,{recursive:true});
 for(const theme of ['light','dark'])for(const width of [1440,1024,900,768,600,390,320]){
  await p.setViewportSize({width,height:1100});await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.waitForTimeout(130);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${theme}/${width}`);
  if([1440,390].includes(width)){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${dir}/journey-${theme}-${width}.png`,fullPage:true});}
 }
 assert.equal(await p.locator('.journey-scene .journey-pin').first().evaluate(el=>getComputedStyle(el).animationName),'none');
 await p.setViewportSize({width:1440,height:1100});
 await p.getByRole('switch',{name:'Ghé trường trước sự kiện'}).click();
 await p.getByLabel('Giờ bắt đầu · giờ Việt Nam (UTC+7)').fill('2026-12-10T00:20');await p.getByLabel('Nhà → Sự kiện (phút)').fill('40');await p.getByLabel('Đến sự kiện sớm (phút)').fill('10');
 await p.getByRole('button',{name:'Lập hành trình',exact:true}).click();assert.equal(await p.locator('.journey-departure strong').innerText(),'23:30');assert.match(await p.locator('.journey-departure small').innerText(),/09\/12\/2026/);
 scheduleFail=true;await p.getByRole('button',{name:'Tải lại',exact:true}).click();await p.locator('.journey-schedule-check').filter({hasText:'Chưa kiểm tra được lịch'}).waitFor();
 await p.evaluate(()=>{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(ok,fail)=>{window.journeyGeoOK=ok;window.journeyGeoFail=fail;}}});});
 await p.getByRole('button',{name:'Dùng vị trí thiết bị'}).click();await p.getByRole('button',{name:'Xóa địa chỉ',exact:true}).click();await p.evaluate(()=>window.journeyGeoOK({coords:{latitude:10.75,longitude:106.66}}));
 assert.equal(await p.locator('#journey-home').inputValue(),'','late geolocation does not undo explicit clear');
 await p.getByRole('button',{name:'Dùng vị trí thiết bị'}).click();await p.evaluate(()=>window.journeyGeoOK({coords:{latitude:10.75,longitude:106.66}}));await p.waitForFunction(()=>document.querySelector('#journey-home')?.value==='10.750000,106.660000');assert.equal(await p.locator('#journey-home').inputValue(),'10.750000,106.660000');
 await p.getByRole('button',{name:'Dùng vị trí thiết bị'}).click();await p.evaluate(()=>window.journeyGeoFail({code:1}));assert.equal(await p.locator('#journey-home').inputValue(),'10.750000,106.660000','denied location preserves input');
 await p.getByRole('button',{name:'Xóa địa chỉ',exact:true}).click();assert.equal(await p.locator('#journey-home').inputValue(),'');assert.equal(await p.evaluate(()=>localStorage.getItem('drl_journey_v1:user:999')),null);assert.equal(await p.locator('.journey-timeline').count(),0);
 // Detail to journey hands off literal source fields, including room-only fallback.
 await p.locator('[data-nav-id="warehouse"]').click();await p.locator('[data-activity-id="9002"]').click();await p.getByRole('button',{name:'Lập hành trình đến đây'}).click();
 assert.equal(await p.getByLabel('Tên sự kiện',{exact:true}).inputValue(),second.title);assert.equal(await p.getByLabel('Địa điểm sự kiện',{exact:true}).inputValue(),second.location);
 assert.equal(requests.some(r=>decodeURIComponent(r.url).includes(home)||r.body.includes(home)),false,'private address never reaches app/network automatically');
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 await p.setViewportSize({width:390,height:844});await p.getByRole('button',{name:'Thêm mục điều hướng'}).click();await p.getByRole('button',{name:'Lộ trình tối ưu'}).click();await p.locator('.journey-crosslink').waitFor();await p.getByRole('button',{name:'Lập hành trình',exact:true}).click();await p.locator('.journey-form').waitFor();
 await p.getByRole('button',{name:'Thêm mục điều hướng'}).click();await p.getByRole('button',{name:'Lộ trình tối ưu'}).click();await p.getByRole('button',{name:'Tối ưu hóa',exact:true}).click();await p.locator('.route-journey-action').first().click();assert.equal(await p.getByLabel('Tên sự kiện',{exact:true}).inputValue(),item.title);assert.equal(optimizations.length,1);
 await p.emulateMedia({reducedMotion:'no-preference'});
 await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true,introSound:false}));window.dispatchEvent(new Event('settings:changed'));});
 await p.waitForFunction(()=>document.querySelector('[data-buddy-motion="on"]'));
 assert.equal(await p.locator('.journey-scene .journey-pin').first().evaluate(el=>getComputedStyle(el).animationName),'journey-pin');
 await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false,introSound:false}));window.dispatchEvent(new Event('settings:changed'));});
 await p.waitForFunction(()=>document.querySelector('[data-buddy-motion="off"]'));
 assert.equal(await p.locator('.journey-scene .journey-pin').first().evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.equal(requests.some(r=>decodeURIComponent(r.url).includes(home)||r.body.includes(home)),false);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('Journey browser: PASS (validation, consent, no address network leak, opt-in storage/clear, preservation across tabs, detail/pathway/schedule entry, time/conflicts/stale plan/calendar, overnight, offline schedule, 320–1440 light/dark, reduced motion, no fixture writes)');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
