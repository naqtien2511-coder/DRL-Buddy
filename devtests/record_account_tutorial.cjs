// Produces tutorial screencast frames from the actual UI with EMPTY fixture data.
// Usage: PLAYWRIGHT_MODULE=... TUTORIAL_FRAMES=/path node devtests/record_account_tutorial.cjs
// No authentication, credentials, Google window or real student data is recorded.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 const output=path.resolve(process.env.TUTORIAL_FRAMES||'/home/user/tutorials/.account-frames');fs.mkdirSync(output,{recursive:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));
   window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};
  });
  await page.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route('**/api/v1/**',r=>{
   const url=new URL(r.request().url());
   if(r.request().method()!=='GET'){writes.push(url.pathname);return r.fulfill({status:403,json:{detail:'Tutorial: recording only, writes disabled'}});}
   const route=url.pathname.split('/api/v1/')[1];
   const data=route==='auth/me'?{user:null}:route==='auth/config'?{google_ready:true,google_client_id:'tutorial-placeholder.apps.googleusercontent.com'}:route==='dashboard'?{stats:{n_activities:0,n_completed:0,n_verified:0,n_posts:0,n_criteria:5,n_schedule:0},profile:{},score_type_labels:{SELF_DECLARED:'Tự khai báo'},summary:{},progress_rows:[],totals:{min:0,max:0,max_score:100},completed:[],overflow:[],audit:[]}:{};
   return r.fulfill({json:data});
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
  await page.locator('.account-chip').waitFor();await page.waitForTimeout(700);
  await page.addStyleTag({content:`
   #tutorial-layer{position:fixed;inset:0;z-index:10000;pointer-events:none;font-family:'Be Vietnam Pro','Plus Jakarta Sans',sans-serif;color:#f8fafc}
   #tutorial-ring{position:fixed;border:3px solid #5eead4;border-radius:14px;box-shadow:0 0 0 9999px #0206179c,0 0 30px #2dd4bf55;transition:all 400ms cubic-bezier(.22,.8,.25,1)}
   #tutorial-caption{position:fixed;bottom:28px;left:300px;right:32px;max-width:1020px;padding:20px 24px;border:1px solid #36505f;border-radius:18px;background:#101e30;box-shadow:0 15px 60px #0006}
   #tutorial-label{font-size:11px;letter-spacing:1.5px;color:#99f6e4;font-weight:700}
   #tutorial-caption h2{margin:9px 0 7px;font-size:26px;line-height:1.3;font-weight:800;color:#f8fafc}
   #tutorial-caption p{margin:0;font-size:15px;line-height:1.8;max-width:880px;color:#dce9f1}
   #tutorial-footer{margin-top:12px;font-size:10px;color:#a1b7c6;display:flex;align-items:center;justify-content:space-between;gap:12px}
   #tutorial-dots{display:flex;gap:6px}#tutorial-dots i{width:22px;height:4px;border-radius:9px;background:#334155}#tutorial-dots i.active{background:#5eead4}
  `});
  await page.evaluate(()=>{
   const overlay=document.createElement('div');overlay.id='tutorial-layer';overlay.setAttribute('aria-hidden','true');
   overlay.innerHTML='<div id="tutorial-ring"></div><section id="tutorial-caption"><div id="tutorial-label"></div><h2></h2><p></p><div id="tutorial-footer"><span>MINH HỌA GIAO DIỆN · KHÔNG ĐĂNG NHẬP THẬT TRONG GIF</span><span id="tutorial-dots"><i></i><i></i><i></i><i></i></span></div></section>';
   document.body.appendChild(overlay);
  });
  const spotlight=async(selector,step,title,body)=>{
   const box=await page.locator(selector).boundingBox();assert.ok(box,selector);
   await page.evaluate(({box,step,title,body})=>{
    Object.assign(document.getElementById('tutorial-ring').style,{top:`${box.y-6}px`,left:`${box.x-6}px`,width:`${box.width+12}px`,height:`${box.height+12}px`});
    document.getElementById('tutorial-label').textContent=`BẮT ĐẦU VỚI ĐRL BUDDY · BƯỚC ${step}/4`;
    document.querySelector('#tutorial-caption h2').textContent=title;document.querySelector('#tutorial-caption p').textContent=body;
    document.querySelectorAll('#tutorial-dots i').forEach((el,i)=>el.classList.toggle('active',i<step));
   },{box,step,title,body});
   await page.mouse.move(box.x+box.width*.72,box.y+box.height*.5,{steps:15});
  };
  await spotlight('.account-chip',1,'Mở trang Tài khoản','Bấm nút Đăng nhập ở góc trên bên phải. Đây là nơi chọn cách đăng nhập và quản lý tài khoản.');
  await page.waitForTimeout(500);
  const cdp=await page.context().newCDPSession(page),frames=[];let last=0;
  cdp.on('Page.screencastFrame',async event=>{
   if(event.metadata.timestamp-last>=.11){last=event.metadata.timestamp;const file=path.join(output,`${String(frames.length).padStart(4,'0')}.jpg`);fs.writeFileSync(file,Buffer.from(event.data,'base64'));frames.push({file,time:last});}
   await cdp.send('Page.screencastFrameAck',{sessionId:event.sessionId});
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:84,maxWidth:1440,maxHeight:900,everyNthFrame:2});
  await page.waitForTimeout(3500);
  await page.locator('.account-chip').click();await page.locator('.google-btn').waitFor();
  await page.evaluate(()=>{const el=document.getElementById('account-login');scrollTo({top:scrollY+el.getBoundingClientRect().top-110,behavior:'instant'});});
  await spotlight('.google-btn',2,'Cách 1 · Tiếp tục với Google','Chọn nút này rồi tự xác nhận trong cửa sổ Google. Nếu dùng cách này, bạn không cần tạo mật khẩu cục bộ.');
  await page.waitForTimeout(4300);
  await spotlight('.account-local-login > summary',3,'Cách 2 · Dùng tài khoản cục bộ','Mở dòng này để nhập tên đăng nhập và mật khẩu ĐRL Buddy đã tạo. Chỉ cần chọn một trong hai cách đăng nhập.');
  await page.locator('.account-local-login > summary').click();
  await page.waitForTimeout(700);
  await spotlight('.account-local-login',3,'Cách 2 · Dùng tài khoản cục bộ','Nhập tên đăng nhập và mật khẩu ĐRL Buddy, rồi chọn Đăng nhập. Không nhập mật khẩu cổng HCMUS ở đây.');
  await page.waitForTimeout(4300);
  await page.locator('.account-auth-panel').getByRole('button',{name:'Đăng ký',exact:true}).click();
  await spotlight('.account-auth-panel .account-access-card',4,'Chưa có tài khoản cục bộ?','Chọn Đăng ký và điền thông tin của riêng bạn. Đây là lựa chọn thay cho Google, không phải bước bắt buộc sau Google.');
  await page.waitForTimeout(4600);
  await cdp.send('Page.stopScreencast');
  fs.writeFileSync(path.join(output,'frames.json'),JSON.stringify({frames,endTime:Date.now()/1000}));
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log(`Recorded ${frames.length} tutorial frames to ${output}; zero writes/authentication; no page errors`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
