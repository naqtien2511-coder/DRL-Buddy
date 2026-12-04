// Records the REAL opt-in tutorial controls, not a recording-only overlay.
// Empty fixtures, GET-only API; no Google popup, real credentials or auth success.
// PLAYWRIGHT_MODULE=... TUTORIAL_THEME=light TUTORIAL_FRAMES=/path node devtests/record_account_tutorial.cjs
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 const theme=process.env.TUTORIAL_THEME==='light'?'light':'dark';
 const output=path.resolve(process.env.TUTORIAL_FRAMES||`/home/user/tutorials/.account-frames-${theme}`);fs.mkdirSync(output,{recursive:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(theme=>{
   localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true,theme}));
   window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};
  },theme);
  await page.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
  await page.route('**/api/v1/**',r=>{
   const url=new URL(r.request().url());
   if(r.request().method()!=='GET'){writes.push(url.pathname);return r.fulfill({status:403,json:{detail:'Tutorial: recording only, writes disabled'}});}
   const route=url.pathname.split('/api/v1/')[1];
   const data=route==='auth/me'?{user:null}:route==='auth/config'?{google_ready:true,google_client_id:'tutorial-placeholder.apps.googleusercontent.com'}:route==='dashboard'?{stats:{n_activities:0,n_completed:0,n_verified:0,n_posts:0,n_criteria:5,n_schedule:0},profile:{},score_type_labels:{SELF_DECLARED:'Tự khai báo'},summary:{},progress_rows:[],totals:{min:0,max:0,max_score:100},completed:[],overflow:[],audit:[]}:{};
   return r.fulfill({json:data});
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Mở hướng dẫn bắt đầu',exact:true}).click();
  await page.locator('.tutorial-spotlight').waitFor();await page.waitForTimeout(450);
  const cdp=await page.context().newCDPSession(page),frames=[];let last=0;
  cdp.on('Page.screencastFrame',async event=>{
   if(event.metadata.timestamp-last>=.1){last=event.metadata.timestamp;const file=path.join(output,`${String(frames.length).padStart(4,'0')}.jpg`);fs.writeFileSync(file,Buffer.from(event.data,'base64'));frames.push({file,time:last});}
   await cdp.send('Page.screencastFrameAck',{sessionId:event.sessionId});
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:1440,maxHeight:900,everyNthFrame:2});
  await page.waitForTimeout(3700);
  for(let step=2;step<=4;step++){
   const button=page.getByRole('button',{name:'Tiếp theo',exact:true});
   const rect=await button.boundingBox();await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2,{steps:12});
   await button.click();
   await page.waitForFunction(step=>document.querySelector('.tutorial-label')?.textContent.includes(`BƯỚC ${step}/4`),step);
   await page.locator('.tutorial-spotlight').waitFor();await page.waitForTimeout(4300);
  }
  await page.getByRole('button',{name:'Hoàn tất',exact:true}).click();await page.waitForTimeout(1100);
  await cdp.send('Page.stopScreencast');
  fs.writeFileSync(path.join(output,'frames.json'),JSON.stringify({frames,endTime:Date.now()/1000,theme}));
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log(`Recorded ${frames.length} ${theme} tutorial frames; real controls; zero writes/authentication; no page errors`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
