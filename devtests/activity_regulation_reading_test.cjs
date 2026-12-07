// Mixed source records; real evaluator, intercepted API/image responses, never production writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const title='BÁO CÁO CHUYÊN ĐỀ: KỸ NĂNG TÌM KIẾM THÔNG TIN TÀI LIỆU TRONG EDS – TRỰC TUYẾN';
const regulation=JSON.parse(execFileSync('python',['-c','import json;from drl.regulation import reference;print(json.dumps(reference()))'],{encoding:'utf8'}));
const scored=JSON.parse(execFileSync('python',['-c',`import json;from drl.activity_scoring import evaluate;print(json.dumps(evaluate({'title':${JSON.stringify(title)}})))`],{encoding:'utf8'}));
const poster=process.env.ARTICLE_POSTER;const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
const items=Array.from({length:12},(_,i)=>({id:880+i,title:[title,'BÁO CÁO CHUYÊN ĐỀ: Kỹ năng tìm kiếm thông tin tài liệu trong EDS','Teacher Appreciation Tournament 2026','Tham quan DXC Vietnam – khám phá nghề nghiệp IT'][i%4],image_url:i===2?'https://images.test/broken.jpg':i===3?'javascript:alert(1)':i%4===0||i===1?`https://images.test/poster${i}.jpg`:'',source_title:i===0?title.slice(1):undefined,title_adjustment:i===0?'Tiêu đề hiển thị đã bổ sung chữ B bị thiếu; nội dung bài gốc được giữ nguyên.':undefined,source_name:i<2?'Thư viện HCMUS – Tin tức':'Khoa / Câu lạc bộ',url:'https://glib.hcmus.edu.vn/node/783',published_at:'2026-11-27',organizer:'Thư viện Trường Đại học Khoa học tự nhiên, ĐHQG-HCM',scoring:scored,score_range:'5đ',criterion_code:'TC_1',start_time:'2027-03-10 13:30',location:'Thư viện tầng 10 – cơ sở Nguyễn Văn Cừ',campus:'NVC',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',preview:'Khám phá nguồn tài liệu học thuật, thực hành kỹ năng tìm kiếm và khai thác cơ sở dữ liệu phục vụ học tập, nghiên cứu.',done:false}));
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1050},reducedMotion:'reduce'}),errors=[],writes=[],images=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');localStorage.setItem('drl_settings',JSON.stringify({theme:'light',pageAnim:false,introSound:false}));});
 await p.route('https://images.test/**',r=>{images.push({url:r.request().url(),referer:r.request().headers()['referer']});return r.request().url().includes('broken')?r.fulfill({status:404,body:''}):r.fulfill({contentType:poster?'image/jpeg':'image/png',body:poster?fs.readFileSync(poster):png});});
 await p.route('**/api/v1/**',r=>{
  const req=r.request(),u=new URL(req.url()),key=u.pathname.split('/api/v1/')[1];
  if(req.method()!=='GET'){
   if(['activities/880','activities/881'].includes(key)) {writes.push(req.postDataJSON());items[Number(key.split('/')[1])-880].done=!!req.postDataJSON().done;return r.fulfill({json:{ok:true}});}
   if(key==='activities/882')return r.fulfill({status:500,json:{detail:'Fixture failed save'}});
   return r.fulfill({status:403,json:{detail:'No unexpected writes'}});
  }
  const filtered=items.filter(it=>!u.searchParams.get('q')||it.title.toLowerCase().includes(u.searchParams.get('q').toLowerCase()));
  const json=key==='auth/me'?{user:{id:999,username:'fixture',display_name:'Fixture'}}:key==='auth/config'?{}:key==='criteria'?{regulation,items:[]}:key==='activities'?{items:filtered,total:filtered.length}:key.startsWith('activities/')?{overview:{has_content:true,intro:'Buổi chuyên đề giới thiệu kỹ năng khai thác tài liệu học thuật.',highlights:[],notes:[],audience:[],source_text:'Nội dung bài gốc kiểm thử.'}}:key==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:{items:[]};return r.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('[data-nav-id="warehouse"]').click();
 await p.locator('.news-activity-grid').waitFor();assert.equal(await p.locator('.activity-entry').count(),10);
 const dir='/home/user/.cache/reading-split';fs.mkdirSync(dir,{recursive:true});
 const fit=async(name,selector)=>{for(const theme of ['light','dark'])for(const width of [1440,1024,768,390,320]){
  await p.setViewportSize({width,height:1050});await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.waitForTimeout(180);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${name} fits ${theme}/${width}`);
  if(name==='news-grid'){await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(250);}
  if([1440,390].includes(width))await p.locator(selector).screenshot({path:`${dir}/${name}-${theme}-${width}.png`});
 }await p.setViewportSize({width:1440,height:1050});};
 await p.locator('[data-activity-id="882"]').scrollIntoViewIfNeeded();await p.waitForTimeout(180);
 assert.equal(await p.locator('[data-activity-id="882"] .activity-cover.is-placeholder').count(),1,'broken image falls back');
 assert.equal(await p.locator('[data-activity-id="883"] img').count(),0,'executable source not rendered');
 assert.match(await p.locator('[data-activity-id="880"]').innerText(),/Đăng 27\/11\/2026/);
 assert.ok(await p.locator('[data-activity-id="880"] .activity-cover').evaluate(e=>e.getBoundingClientRect().width>150),'cover is not a collapsed icon');
 assert.equal(await p.locator('.activity-quick-toggle').count(),10);
 assert.ok(await p.locator('.activity-score strong').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=28));
 assert.ok(await p.locator('.activity-preview').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=15));
 await fit('news-grid','.warehouse-page');
 await p.locator('[data-activity-id="880"]').click();await p.locator('.activity-article-figure').waitFor();await p.locator('.activity-article-figure img').scrollIntoViewIfNeeded();
 const posterRect=await p.locator('.activity-article-figure').boundingBox(),copyRect=await p.locator('.activity-detail-layout').boundingBox();
 assert.ok(copyRect.x>posterRect.x+posterRect.width,'poster and content are side by side');assert.ok(Math.abs(copyRect.y-posterRect.y)<3);
 assert.match(await p.locator('.detail-done .participation-score').innerText(),/\+5đ/);
 await p.locator('.detail-done input').check();assert.equal(writes.length,0,'detail checkbox is draft until Save');await p.locator('.detail-done input').uncheck();
 assert.equal(await p.locator('.activity-article-figure img').getAttribute('referrerpolicy'),'no-referrer');
 assert.match(await p.locator('.activity-article-figure figcaption').innerText(),/Ảnh từ Thư viện HCMUS/);await fit('article-photo','.activity-brief-card');
 await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).click();
 const toggle=p.getByRole('button',{name:`Đánh dấu đã tham gia: ${title}`,exact:true}).first();await toggle.click();await p.waitForTimeout(250);
 assert.equal(writes.length,1);assert.equal(writes[0].done,true);assert.equal(await p.locator('.activity-entry').first().getAttribute('data-done'),'true');
 await p.locator('.activity-entry').nth(1).locator('.activity-quick-toggle').click();await p.waitForTimeout(180);assert.equal(writes.length,2);assert.equal(await p.locator('.activity-entry').nth(1).getAttribute('data-done'),'true');assert.equal(await p.locator('.activity-brief-card').count(),0,'grid quick toggle never opens details');
 await p.locator('.activity-entry').nth(2).locator('.activity-quick-toggle').click();await p.waitForTimeout(180);assert.equal(await p.locator('.activity-entry').nth(2).getAttribute('data-done'),'false','failed save does not mark participation');
 await p.locator('[data-activity-id="882"]').click();await p.locator('.activity-brief-card').waitFor();await p.waitForTimeout(180);assert.equal(await p.locator('.activity-article-figure').isVisible(),false,'bad poster does not leave an empty split column');await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).click();
 await p.getByRole('navigation',{name:'Phân trang hoạt động phía trên',exact:true}).getByRole('button',{name:'Trang sau',exact:true}).click();assert.equal(await p.locator('.activity-entry').count(),2);
 await p.getByPlaceholder('Tên hoạt động, chủ đề bạn quan tâm…').fill('EDS');await p.waitForTimeout(650);assert.equal(await p.locator('.activity-entry').count(),6);

 await p.setViewportSize({width:1440,height:1050});
 const help=p.getByRole('button',{name:'Mở hướng dẫn bắt đầu',exact:true});assert.ok(await help.evaluate(e=>e.previousElementSibling.tagName==='NAV'),'help restored below navigation');
 await p.locator('[data-nav-id="criteria"]').click();await p.locator('.regulation-reference').waitFor();await p.locator('.regulation-group>summary').first().click();
 assert.equal(await p.locator('[data-rule-code="1.2"] .regulation-point-tiers>div').count(),4);
 assert.equal(await p.locator('[data-rule-code="1.4"] .regulation-point-tiers>div').count(),5);
 assert.match(await p.locator('[data-rule-code="1.7"] .regulation-points').innerText(),/cộng tác viên/);
 const row=p.locator('[data-rule-code="1.5"]');const rowCopy=await row.locator('.regulation-rule-copy').boundingBox(),rowPoints=await row.locator('.regulation-points').boundingBox();assert.ok(rowPoints.x>rowCopy.x+rowCopy.width);
 assert.ok(await row.locator('.regulation-rule-note').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=15));
 await fit('criteria-split','.regulation-reference');
 const search=p.getByPlaceholder('Tìm mã, tên tiêu chí hoặc minh chứng…');await search.fill('6.4');await p.waitForTimeout(200);assert.match(await p.locator('[data-rule-code="6.4"]').innerText(),/−20đ/);assert.match(await p.locator('[data-rule-code="6.4"]').innerText(),/−10đ/);
 await search.fill('4.7');await p.waitForTimeout(200);assert.match(await p.locator('[data-rule-code="4.7"]').innerText(),/\+10đ/);assert.match(await p.locator('[data-rule-code="4.7"]').innerText(),/tại học kỳ đánh giá/);
 assert.equal(images.some(x=>x.referer),false,'source image receives no app referrer');assert.deepEqual(errors,[]);
 console.log('PASS prominent conditional points, all-card quick toggles, poster/content split+draft action, help below navigation, regulation split rates/GPA tiers/notes/search, editorial lead+grid, real-source image rendering, attribution/publication vs event date, lazy/error/no-image/security fallback, detail+back, save participation, pagination/search,320–1440 light/dark; intercepted APIs/media only');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
