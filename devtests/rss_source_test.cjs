// All API responses synthetic; no network feed or personal database mutations.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];let valid=true;
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false})));
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 const source={id:1,name:'Đoàn Khoa – Liên Chi Hội Toán - Tin học (RSS)',source_type:'math_youth_rss',url:'https://rss.app/feeds/T7gM0hv4pxdmRErl.xml',connection_status:'AUTO_CRAWL'};
 await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'&&k!=='crawler/health')return r.fulfill({status:403,json:{detail:'Blocked test write'}});
  const data=k==='auth/me'?{user:{id:901,username:'fixture'}}:k==='auth/config'?{google_ready:false}:k==='crawler/sources'?{sources:[source],supported_sources:[{key:source.source_type,name:source.name,url:source.url}],duplicates:0,stats:{n_posts:1}}:k==='crawler/health'?{items:[{Nguồn:source.name,HTTP:200,probe_kind:'rss',rss_readable:valid,'Chi tiết':valid?'RSS hợp lệ: 1 bài trong feed':'RSS không đọc được; kiểm tra hạn mức RSS.app'}]}:k==='dashboard'?{profile:{},stats:{n_activities:1},totals:{},progress_rows:[]}:k==='activities'?{items:[],total:1}:{};
  return r.fulfill({json:data});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
 await p.locator('[data-nav-id="crawler"]').click();await p.locator('.crawler-source').waitFor();
 assert.match(await p.locator('.crawler-source').innerText(),/RSS.*Tự động/s);
 for(const theme of ['dark','light'])for(const width of [1440,768,390,320]){await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);await p.setViewportSize({width,height:1000});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width}`);}
 await p.setViewportSize({width:1440,height:1000});await p.getByRole('button',{name:'Kiểm tra nguồn',exact:true}).click();await p.getByText('HTTP 200 · Đọc được RSS',{exact:false}).waitFor();
 valid=false;await p.getByRole('button',{name:'Kiểm tra nguồn',exact:true}).click();await p.getByText('HTTP 200 · Không đọc được RSS',{exact:false}).waitFor();assert.equal(await p.locator('.crawler-result .has-error').count(),1);
 assert.deepEqual(errors,[]);console.log('PASS RSS source catalog+label+automatic badge, valid/invalid health UI, light/dark320–1440 no overflow/errors/real writes');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
