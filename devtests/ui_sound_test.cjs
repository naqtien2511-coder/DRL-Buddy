// Policy regression: only entrance bubbles may use Web Audio. APIs are fixtures.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const browser=await chromium.launch();try{
 const make=async({settings={},reduced='no-preference',authenticated=false,unsupported=false}={})=>{
  const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:reduced}),errors=[];p.on('pageerror',e=>errors.push(e.message));let done=false;
  await p.addInitScript(({settings,unsupported})=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true,uiSound:true,...settings}));window.audio={created:0,osc:0,contexts:[]};const Native=window.AudioContext;if(unsupported){window.AudioContext=undefined;window.webkitAudioContext=undefined;}else if(Native)window.AudioContext=class extends Native{constructor(...args){super(...args);audio.created++;audio.contexts.push(this);}createOscillator(){audio.osc++;return super.createOscillator();}};},{settings,unsupported});
  await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
  await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];
   if(r.request().method()!=='GET'){if(k==='activities/1'){const v=r.request().postDataJSON();if(v.done!==undefined)done=v.done;return r.fulfill({json:{ok:true}});}return r.fulfill({status:403,json:{detail:'Blocked'}});}
   const item={id:1,title:'Hoạt động thử im lặng',label:'POTENTIAL_DRL',status:'NONE',done};
   return r.fulfill({json:k==='auth/me'?{user:authenticated?{id:901,username:'fixture'}:null}:k==='auth/config'?{google_ready:false}:k==='activities'?{items:[item],total:1}:k==='activities/1'?{overview:{has_content:true,intro:'Nội dung thử nghiệm từ nguồn đã lưu, không phát âm khi mở.',source_text:'Nguồn thử nghiệm.'}}:k==='dashboard'?{profile:{},stats:{n_activities:1},totals:{},progress_rows:[]}:k==='chat/config'?{ready:false}:{}});
  });
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});return {p,errors};
 };
 const {p,errors}=await make();assert.equal(await p.evaluate(()=>audio.created),0,'landing has no autoplay');await enterWorkspace(p);
 await p.waitForFunction(()=>audio.osc===20);assert.equal(await p.evaluate(()=>audio.created),1,'StrictMode does not double-start the entrance sound');assert.equal(await p.locator('.entrance-bubble').count(),42);
 await p.locator('.bubble-entrance').waitFor({state:'detached',timeout:5000});assert.ok(await p.evaluate(()=>audio.contexts.every(c=>c.state==='closed')),'entrance finish closes audio');
 const snapshot=await p.evaluate(()=>({created:audio.created,osc:audio.osc}));
 await p.locator('[data-nav-id="warehouse"]').click();await p.locator('.activity-mark-done').click();await p.waitForFunction(()=>document.querySelector('.activity-mark-done')?.getAttribute('aria-pressed')==='true');
 assert.equal(await p.locator('.activity-participation-wave').count(),1,'visual wave retained without water audio');
 await p.locator('.activity-tile').click();await p.locator('.brief-read-full').waitFor();assert.equal(await p.getByRole('button',{name:/Sao chép thông tin|Tải lịch/}).count(),0);
 await p.locator('.brief-read-full').click();await p.keyboard.press('Escape');await p.locator('.detail-save').click();await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).click();
 await p.locator('.warehouse-done-filter').click();await p.locator('.theme-toggle').click();
 await p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true}).click();await p.locator('.chat-scope-list button').first().click();await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
 await p.locator('[data-nav-id="settings"]').click();assert.equal(await p.getByRole('switch',{name:'Âm thanh thao tác',exact:true}).count(),0);
 const intro=p.getByRole('switch',{name:'Tiếng bong bóng chào mừng',exact:true});assert.equal(await intro.getAttribute('aria-checked'),'true');await intro.click();await intro.click();
 assert.deepEqual(await p.evaluate(()=>({created:audio.created,osc:audio.osc})),snapshot,'no sidebar, button, toggle, chat, save or participation sounds, even legacy uiSound:true');
 // Every replay now starts bubble audio again, by the latest user preference.
 await p.getByRole('button',{name:'Gặp lại Buddy ở Tổng quan',exact:false}).click();await p.locator('.bubble-entrance').waitFor();await p.waitForFunction(expected=>audio.osc===expected,snapshot.osc+20);assert.equal(await p.evaluate(()=>audio.created),snapshot.created+1);
 await p.getByRole('button',{name:'Bỏ qua hiệu ứng bong bóng',exact:true}).click();await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.equal(await p.locator('.bubble-entrance').count(),0);assert.equal(await p.evaluate(()=>audio.created),0,'no replay on same-tab reload');assert.deepEqual(errors,[]);await p.close();
 for(const options of [{settings:{introSound:false}},{reduced:'reduce'},{unsupported:true}]){
  const {p,errors}=await make(options);await enterWorkspace(p);await p.waitForTimeout(150);assert.equal(await p.evaluate(()=>audio.created),0);
  if(options.reduced==='reduce')assert.equal(await p.locator('.bubble-entrance').count(),0);
  if(options.unsupported)assert.equal(await p.getByRole('button',{name:'Bật tiếng bong bóng',exact:true}).count(),0);
  await p.locator('[data-nav-id="warehouse"]').click();assert.equal(await p.evaluate(()=>audio.created),0);assert.deepEqual(errors,[]);await p.close();
 }
 // A fresh authenticated document cannot force audible autoplay. The explicit
 // bubble control remains available if the browser has not received a gesture.
 const auth=await make({authenticated:true});await auth.p.locator('.hero-greeting').waitFor();await auth.p.waitForFunction(()=>audio.created===1);await auth.p.mouse.click(800,220);await auth.p.waitForFunction(()=>audio.osc===20);await auth.p.getByRole('button',{name:'Tắt tiếng bong bóng',exact:true}).click();await auth.p.mouse.click(800,220);await auth.p.waitForTimeout(100);assert.equal(await auth.p.evaluate(()=>audio.osc),20,'explicit mute survives gestures');await auth.p.getByRole('button',{name:'Bật tiếng bong bóng',exact:true}).click();await auth.p.waitForFunction(()=>audio.osc===40);await auth.p.getByRole('button',{name:'Bỏ qua hiệu ứng bong bóng',exact:true}).click();assert.ok(await auth.p.evaluate(()=>audio.contexts.every(c=>c.state==='closed')));assert.deepEqual(auth.errors,[]);
 console.log('PASS automatic bubbles on every entrance/StrictMode/cleanup, all interactions silent despite legacy opt-in, audible replay/silent reload, intro opt-out, reduced motion, unsupported audio, browser gesture retry/manual mute+unmute');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
