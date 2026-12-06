// Real animation/observer checks; no live data or mutation requests.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const out=process.env.LANDING_MOTION_CAPTURE;if(out)fs.mkdirSync(out,{recursive:true});
 const ctx=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference',...(out?{recordVideo:{dir:out,size:{width:1440,height:900}}}:{})});
 const p=await ctx.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/v1/**',r=>{requests.push([r.request().method(),new URL(r.request().url()).pathname]);return r.fulfill({json:{user:null}});});
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
 const root=p.locator('.buddy-landing');await root.waitFor();
 const name=sel=>p.locator(sel).first().evaluate(e=>getComputedStyle(e).animationName);
 const loopCount=()=>root.evaluate(e=>e.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===Infinity&&a.playState==='running').length);
 await p.waitForFunction(()=>document.querySelector('.landing-hero-art').dataset.inView==='true');
 for(const [s,n] of [['.landing-hero-whale','lp-whale-swim'],['.landing-hero-whale .buddy-fin','lp-fin-wave'],['.landing-hero-whale .buddy-eyes','lp-blink'],['.bubble-one','lp-bubble-rise'],['.art-chip-calendar','lp-chip-drift']])assert.equal(await name(s),n);
 const t1=await p.locator('.landing-hero-whale').evaluate(e=>getComputedStyle(e).transform);await p.waitForTimeout(350);assert.notEqual(await p.locator('.landing-hero-whale').evaluate(e=>getComputedStyle(e).transform),t1,'whale really swims');
 assert.ok(await loopCount()>5);if(out)await p.waitForTimeout(3200);
 await p.getByRole('button',{name:'Tạm dừng chuyển động trang chủ'}).click();assert.equal(await root.getAttribute('data-animated'),'false');assert.equal(await loopCount(),0);
 assert.equal(await name('.landing-hero-art'),'none');
 await p.getByRole('button',{name:'Bật chuyển động trang chủ'}).focus();await p.keyboard.press('Enter');assert.equal(await root.getAttribute('data-animated'),'true');assert.ok(await loopCount()>5);
 const row=p.locator('.landing-feature-row').first();await row.scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('.landing-feature-row').dataset.inView==='true');assert.equal(await name('.landing-feature-row'),'lp-section-reveal');assert.equal(await name('.landing-demo-ticket'),'lp-ticket-hello');
 await p.waitForFunction(()=>document.querySelector('.landing-hero-art').dataset.inView==='false');assert.equal(await name('.landing-hero-whale'),'none','offscreen swim stops');assert.equal(await loopCount(),0);
 if(out)await p.waitForTimeout(1200);
 await p.locator('.picture-calendar').scrollIntoViewIfNeeded();await p.waitForFunction(()=>getComputedStyle(document.querySelector('.demo-class')).animationName==='lp-calendar-place');assert.equal(await name('.class-3'),'lp-calendar-place');if(out)await p.waitForTimeout(1600);
 await p.locator('.picture-goal').scrollIntoViewIfNeeded();await p.waitForFunction(()=>getComputedStyle(document.querySelector('.demo-goal-target')).animationName==='lp-target-hello');assert.equal(await name('.demo-goal-steps li'),'lp-goal-step');if(out)await p.waitForTimeout(1600);
 await p.locator('.landing-final-cta').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('.landing-final-cta').dataset.inView==='true');assert.equal(await name('.landing-final-whale'),'lp-footer-bob');if(out)await p.waitForTimeout(2300);
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await loopCount(),0);assert.equal(await name('.landing-final-whale'),'none');assert.equal(await name('.landing-feature-row'),'none');
 await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});await p.waitForFunction(()=>document.querySelector('.buddy-landing').dataset.animated==='false');assert.equal(await loopCount(),0);
 await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));dispatchEvent(new Event('settings:changed'));});await p.waitForFunction(()=>document.querySelector('.buddy-landing').dataset.animated==='true');
 // Page visibility suspension and resume (without relying on headless tab focus).
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await p.waitForFunction(()=>document.querySelector('.buddy-landing').dataset.animated==='false');assert.equal(await loopCount(),0);
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await p.waitForFunction(()=>document.querySelector('.buddy-landing').dataset.animated==='true');
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [320,390,768,1024,1440]){
   await p.setViewportSize({width,height:width<500?568:900});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(100);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),theme+'/'+width);
   const controls=await p.locator('.landing-header-actions button').all();let right=0;
   for(const c of controls){const box=await c.boundingBox();assert.ok(box.x>=right&&box.x+box.width<=width,'header controls fit');right=box.x+box.width;}
  }
 }
 await p.setViewportSize({width:1440,height:900});await p.locator('.landing-login').click();await p.locator('.buddy-login').waitFor();assert.equal(await root.count(),0);await p.keyboard.press('Escape');await root.waitFor();
 assert.deepEqual(requests.filter(([method])=>method!=='GET'),[]);assert.ok(requests.every(([,url])=>/\/auth\/(me|config)$/.test(url)));assert.deepEqual(errors,[]);
 const video=p.video();await ctx.close();if(out)await video.saveAs(out+'/buddy-landing-motion.webm');
 console.log('PASS real whale/fin/tail/blink/bubble loops,scroll reveal+staggered ticket/calendar/goal,offscreen stop,pause keyboard toggle,UI off/OS reduce,hidden-page suspend,responsive320–1440 light/dark,login unmount/observer cleanup,no student reads or writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
