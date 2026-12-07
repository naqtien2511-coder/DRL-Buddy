// PDF result rendered from the real evaluator; all browser APIs intercepted.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const records=[{title:'Đăng ký tham tham công ty DXC VIETNAM ngày16/12',description:'Tham quan văn phòng, ServiceNow Career, Office tour. Có danh sách chính thức và cộng ĐRL.',criterion_code:'TC_4'},{title:'𝑻𝑬𝑨𝑪𝑯𝑬𝑹 𝑨𝑷𝑷𝑹𝑬𝑪𝑰𝑨𝑻𝑰𝑶𝑵 𝑻𝑶𝑼𝑹𝑵𝑨𝑴𝑬𝑵𝑻 2026',description:'Giải đấu cho những người yêu cờ. https://go.hcmuschess.edu.vn/tat2026-regulations',organizer:'Câu lạc bộ Cờ vua Trường Đại học Khoa học Tự nhiên'}];
const scores=JSON.parse(execFileSync('python',['-c',"import json,sys;from drl.activity_scoring import evaluate;print(json.dumps([evaluate(a) for a in json.loads(sys.argv[1])]))",JSON.stringify(records)],{encoding:'utf8'}));
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false,introSound:false}));});
 const items=records.map(({title},i)=>({id:998+i,title,organizer:'Đơn vị kiểm thử',scoring:scores[i],criterion_code:scores[i].criterion_code,label:'POTENTIAL_DRL',score_range:i?'5–10đ':'5đ',start_time:'2027-03-10 08:00',end_time:'2027-03-10 10:00',location:'Cơ sở Nguyễn Văn Cừ',campus:'NVC',status:'NEEDS_HUMAN_REVIEW',preview:'Nội dung minh họa giao diện kiểm thử.'}));
 await p.route('**/api/v1/**',r=>{
  const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){writes.push(key);return r.fulfill({status:403,json:{detail:'Test blocks writes'}});}
  const json=key==='auth/me'?{user:{id:999,username:'test',display_name:'Fixture'}}:key==='auth/config'?{google_ready:false}:key==='activities'?{items,total:2}:key.startsWith('activities/')?{overview:{intro:'Nội dung minh họa giao diện kiểm thử.',has_content:true,highlights:[],audience:[],notes:[],source_text:'Nội dung minh họa giao diện kiểm thử.'}}:key==='dashboard'?{profile:{},totals:{},stats:{},progress_rows:[]}:{items:[]};
  return r.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
 await p.locator('[data-nav-id="warehouse"]').click();
 assert.match(await p.locator('[data-activity-id="998"]').innerText(),/5đ/);
 assert.match(await p.locator('[data-activity-id="998"]').innerText(),/Mục 1.9/);
 assert.match(await p.locator('[data-activity-id="999"]').innerText(),/5–10đ/);
 assert.doesNotMatch(await p.locator('.warehouse-page').innerText(),/3–5đ/);
 const dir='/home/user/.cache/career-tournament';fs.mkdirSync(dir,{recursive:true});
 for(const id of [998,999]){
  await p.locator(`[data-activity-id="${id}"]`).click();
  await p.getByRole('region',{name:'Căn cứ quy đổi điểm'}).waitFor();
  const evidence=p.locator('.activity-rule-evidence');
  await evidence.locator('summary').click();await p.waitForTimeout(330);
  assert.match(await evidence.innerText(),id===998?/đề xuất mục1.9/:/hoàn tất vòng đầu/);
  assert.equal(await evidence.locator('a').getAttribute('href'),scores[id-998].source_url);
  assert.match(await p.locator('.brief-fact-score').innerText(),id===998?/Mục 1.9/:/chờ xác nhận cấp/);
  if(id===999)assert.match(await evidence.locator('summary').innerText(),/Cấp Khoa \+5đ · cấp Trường trở lên \+10đ/);
  for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){
   await p.setViewportSize({width,height:900});await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await p.waitForTimeout(550);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${id}/${theme}/${width}`);
   assert.ok(await evidence.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   if(width===1440||width===390)await p.screenshot({path:`${dir}/warehouse-${id}-${theme}-${width}.png`,fullPage:true});
  }
  await p.setViewportSize({width:1440,height:900});await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).click();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 console.log('PASS career visit1.9+5, tournament3.1+5–10pending level, real evaluator, match-note and official conditions,320–1440/light+dark; no writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
