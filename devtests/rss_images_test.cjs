// Fixture-only browser writes: RSS input, image recovery, provenance, responsive layout.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const title='SEMINAR THỐNG KÊ: LOGISTIC REGRESSION MODEL FOR DIFFERENTIALLY–PRIVATE MATRIX MASKING DATA';
const page='https://www.math.hcmus.edu.vn/tin-tuc/tin-nghien-cuu/1456-seminar_thong_ke-09-12-26';
const image='https://www.math.hcmus.edu.vn/images/2026/Pictures/Seminar_Thong_ke_09-12_2026.png';
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1050},reducedMotion:'reduce'}),errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');localStorage.setItem('drl_settings',JSON.stringify({theme:'light',pageAnim:false,introSound:false}));});
 const item={id:9001,title,source_name:'Khoa Toán – Tin học',url:'https://m.facebook.com/khoatoantinhoc/posts/fixture',preview:'Seminar Thống kê dành cho sinh viên, học viên cao học và nhà nghiên cứu.',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',scoring:{known:true,min:5,max:5,rule_code:'1.9',criterion_number:3},done:false};
 let feedFails=false;
 await p.route(image,r=>r.fulfill({contentType:'image/png',body:fs.readFileSync(process.env.RSS_POSTER||'/home/user/.cache/math-logistic-poster.png')}));
 await p.route('**/api/v1/**',r=>{
  const req=r.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
  if(req.method()!=='GET'){
   writes.push({key,body:req.postDataJSON()});
   if(key==='extension/feed')return feedFails?r.fulfill({status:422,json:{detail:'Không tải được nguồn. Kiểm tra đường dẫn và kết nối.'}}):r.fulfill({json:{ok:true,inserted:0,duplicates:16,media_updated:1,activities:0,errors:[]}});
   if(key==='activities/9001/image')return r.fulfill({json:{ok:true,found:true,image_url:image,image_page_url:page,image_method:'title_match',message:'Đã bổ sung ảnh từ nguồn phù hợp.'}});
   return r.fulfill({status:403,json:{detail:'Unexpected fixture write'}});
  }
  return r.fulfill({json:key==='auth/me'?{user:{id:999,display_name:'Fixture'}}:key==='activities'?{items:[item],total:1}:key==='activities/9001'?{overview:{intro:item.preview,has_content:true}}:key==='crawler/sources'?{sources:[],supported_sources:[],stats:{},duplicates:{}}:key==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:{items:[]}});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
 await p.locator('[data-nav-id="crawler"]').click();await p.locator('#extension-feed-url').fill('https://rss.app/feeds/T7gM0hv4pxdmRErl.xml');
 await p.getByRole('button',{name:'Đọc & lưu feed'}).click();await p.locator('.extension-success').filter({hasText:'bổ sung ảnh cho 1 bài đã có'}).waitFor();
 feedFails=true;await p.getByRole('button',{name:'Đọc & lưu feed'}).click();await p.locator('.extension-feed .extension-error').waitFor();
 assert.ok(!(await p.locator('.extension-feed').innerText()).includes('Máy chủ đang gặp trục trặc'));
 await p.locator('[data-nav-id="warehouse"]').click();await p.locator('[data-activity-id="9001"]').click();
 await p.getByRole('button',{name:'Tìm ảnh theo tiêu đề gốc',exact:true}).click();await p.locator('.activity-article-figure img').waitFor();
 await p.waitForFunction(()=>document.querySelector('.activity-article-figure img')?.naturalWidth>0);
 assert.equal(await p.locator('.activity-article-figure figcaption a').getAttribute('href'),page);
 assert.match(await p.locator('.activity-article-figure figcaption').innerText(),/Ảnh đối chiếu theo tiêu đề gốc/);
 assert.equal(await p.locator('.detail-done input').isChecked(),false,'image update never checks attendance');
 const dir='/home/user/.cache/rss-images';fs.mkdirSync(dir,{recursive:true});
 for(const theme of ['light','dark'])for(const width of [1440,1024,768,390,320]){
  await p.setViewportSize({width,height:1050});await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.waitForTimeout(160);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`fits ${theme}/${width}`);
  if(width===1440||width===390)await p.locator('.activity-brief-card').screenshot({path:`${dir}/poster-${theme}-${width}.png`});
 }
 assert.deepEqual(errors,[]);assert.equal(writes.filter(x=>x.key==='activities/9001/image').length,1);assert.equal(writes.length,3);
 console.log('RSS images: PASS (direct feed input, reimport message, feed error isolation, title-match poster + provenance, attendance unchanged, 320–1440 light/dark; mocked writes only)');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
