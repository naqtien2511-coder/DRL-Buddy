const enterWorkspace=require('./enter_workspace.cjs');
// Mock APIs only. Native Web Audio inspected, not a claim of audible output.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['dark','light']){
   const context=await browser.newContext({viewport:{width:1440,height:1000},timezoneId:'Asia/Ho_Chi_Minh',reducedMotion:'no-preference'});
   const p=await context.newPage();let user={id:901,username:'fixture',display_name:'Harry Cooper (Quang Tiến)',email:'long.synthetic.account.address@example.test'};const errors=[],writes=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date('2026-11-30T02:00:00Z'));
   await p.addInitScript(theme=>{
    localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:true,uiSound:false}));
    const Native=window.AudioContext||window.webkitAudioContext;
    window.__bubbleAudio={created:0,oscillators:0,closed:0,contexts:[]};
    if(Native)window.AudioContext=class extends Native{
     constructor(...args){super(...args);window.__bubbleAudio.created++;window.__bubbleAudio.contexts.push(this);}
     createOscillator(){window.__bubbleAudio.oscillators++;return super.createOscillator();}
     close(){window.__bubbleAudio.closed++;return super.close();}
    };
   },theme);
   await p.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.route('**/api/v1/**',r=>{
    const endpoint=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(endpoint);return r.fulfill({status:403,json:{detail:'No writes allowed'}});}
    const data=endpoint==='auth/me'?{user}:endpoint==='auth/config'?{google_ready:false}:endpoint==='activities'?{items:[{id:1,title:'Hoạt động fixture'}],total:5}:endpoint==='dashboard'?{profile:{full_name:'SHARED PROFILE MUST NOT BECOME ACCOUNT NAME'},stats:{n_activities:5,n_posts:24},progress_rows:[],totals:{}}:{};
    return r.fulfill({json:data});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   await p.locator('.hero-greeting').waitFor();await p.evaluate(()=>document.fonts.ready);
   assert.equal(await p.locator('.hero-greeting').innerText(),'Chào buổi sáng, Harry!');
   const name=p.locator('.account-chip-name');assert.equal(await name.innerText(),'Harry Cooper (Quang Tiến)');
   assert.ok(await name.evaluate(e=>e.scrollWidth<=e.clientWidth),'the requested display name fits desktop');
   assert.equal(await p.locator('.account-chip-shell').evaluate(e=>getComputedStyle(e).width),'312px');
   assert.equal(await p.locator('.account-chip-subtitle').innerText(),'Tài khoản ĐRL Buddy');assert.ok(await p.locator('.account-chip-subtitle').evaluate(e=>e.scrollWidth<=e.clientWidth),'short subtitle fits without truncation');
   const description=await p.locator('.hero-message').evaluate(e=>{const s=getComputedStyle(e);return {size:s.fontSize,color:s.color,top:s.marginTop};});
   assert.equal(description.size,'15px');assert.equal(description.top,'12px');if(theme==='dark')assert.equal(description.color,'rgb(203, 213, 225)');
   assert.equal(await p.locator('.dashboard-next-step').evaluate(e=>getComputedStyle(e).marginTop),'18px');
   const intro=p.locator('.bubble-entrance');assert.equal(await intro.count(),1);assert.equal(await p.locator('.entrance-bubble').count(),42);
   assert.equal(await intro.evaluate(e=>getComputedStyle(e).pointerEvents),'none','not a click/scroll gate');
   assert.equal(await p.evaluate(()=>window.__bubbleAudio.created),0,'no new-document audio before a gesture');
   await p.getByRole('button',{name:'Bật tiếng bong bóng',exact:true}).click();
   await p.getByRole('button',{name:'Tắt tiếng bong bóng',exact:true}).waitFor();
   assert.equal(await p.evaluate(()=>window.__bubbleAudio.oscillators),20);
   assert.equal(await p.evaluate(()=>window.__bubbleAudio.contexts.at(-1).state),'running');
   await p.getByRole('button',{name:'Tắt tiếng bong bóng',exact:true}).click();
   assert.equal(await p.evaluate(()=>window.__bubbleAudio.contexts.at(-1).state),'closed');
   // Underlying controls remain clickable while transparent scene is present.
   await p.getByRole('button',{name:'Mở menu tài khoản',exact:true}).click();await p.getByRole('menu').waitFor();
   await p.getByRole('button',{name:'Mở menu tài khoản',exact:true}).click();
   await p.getByRole('button',{name:'Bỏ qua hiệu ứng bong bóng',exact:true}).click();assert.equal(await intro.count(),0);
   assert.equal(await p.locator('.account-tutorial').count(),0,'tutorial still explicitly opt-in');
   await p.locator('[data-nav-id="warehouse"]').click();await p.locator('[data-nav-id="dashboard"]').click();assert.equal(await intro.count(),0,'no replay on route remount');
   await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.equal(await intro.count(),0,'once per browser tab session');
   await p.screenshot({path:`/home/user/pwtest/welcome-dashboard-${theme}.png`});
   // Explicit replay from Settings, with auto dismissal and context cleanup.
   const replay=async()=>{await p.setViewportSize({width:1440,height:1000});await p.locator('[data-nav-id="settings"]').click();await p.getByRole('button',{name:'Gặp lại Buddy ở Tổng quan',exact:false}).click();};
   await replay();await intro.waitFor();await p.waitForTimeout(250);await p.screenshot({path:`/home/user/pwtest/welcome-bubbles-${theme}.png`});
   await intro.waitFor({state:'detached',timeout:5000});
   assert.ok(await p.evaluate(()=>window.__bubbleAudio.contexts.every(c=>c.state==='closed')),'all intro audio contexts closed');
   await replay();await intro.waitFor();await p.keyboard.press('Escape');assert.equal(await intro.count(),0);
   // Greeting follows local time rather than hardcoding morning/Harry.
   await p.clock.setFixedTime(new Date('2026-11-30T07:00:00Z'));await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.equal(await p.locator('.hero-greeting').innerText(),'Chào buổi chiều, Harry!');
   await p.clock.setFixedTime(new Date('2026-11-30T12:00:00Z'));await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.equal(await p.locator('.hero-greeting').innerText(),'Chào buổi tối, Harry!');
   // Explicitly replay on narrow screens, without covering the bottom nav.
   await replay();await intro.waitFor();await p.setViewportSize({width:320,height:568});
   const controls=await p.locator('.bubble-entrance-controls').boundingBox(),nav=await p.locator('.mobile-navigation').boundingBox();
   assert.ok(controls.x>=0&&controls.x+controls.width<=320&&controls.y>=0&&controls.y+controls.height<nav.y);
   await p.getByRole('button',{name:'Bỏ qua hiệu ứng bong bóng',exact:true}).click();
   for(const width of [320,390,768,1024,1440]){
    await p.setViewportSize({width,height:900});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    const box=await p.locator('.account-toolbar').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   // Disabling UI motion suppresses the intro even when explicitly replayed.
   await p.setViewportSize({width:1440,height:1000});await p.locator('[data-nav-id="settings"]').click();await p.getByRole('switch',{name:'Chuyển động mượt',exact:true}).click();await p.getByRole('button',{name:'Gặp lại Buddy ở Tổng quan',exact:false}).click();assert.equal(await intro.count(),0);
   await p.locator('[data-nav-id="settings"]').click();await p.getByRole('switch',{name:'Chuyển động mượt',exact:true}).click();await p.emulateMedia({reducedMotion:'reduce'});await p.getByRole('button',{name:'Gặp lại Buddy ở Tổng quan',exact:false}).click();assert.equal(await intro.count(),0);
   user=null;await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.equal(await p.locator('.hero-greeting').innerText(),'Chào buổi tối!','guest never greeted using shared student data');
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await context.close();
  }
  console.log('PASS 312px account/full requested name/short account subtitle, local-time account greeting,15px brighter hero+spacing,42 nonblocking bubbles,gesture audio20 tones+mute+cleanup,once/session+replay+Skip/Escape,320px bounds,UI off+OS reduce,no tutorial autostart/no real writes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
