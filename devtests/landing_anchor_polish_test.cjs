// Native smooth anchor navigation and final copy refinements. Fixture-only data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/v1/**',r=>{requests.push(r.request().method()+' '+new URL(r.request().url()).pathname);return r.fulfill({json:{user:null}});});
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.buddy-landing').waitFor();
 // Observe real APIs without replacing their behavior.
 await p.evaluate(()=>{window.navCalls=[];const native=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(options){window.navCalls.push({id:this.id,options});return native.call(this,options);};});
 const finishAt=async id=>{await p.waitForFunction(id=>document.activeElement.id===id,id);await p.waitForFunction(()=>document.activeElement.getAnimations().every(a=>a.playState!=='running'));};
 await p.locator('.landing-top-nav a').first().click();assert.equal(await p.evaluate(()=>window.navCalls.at(-1).options.behavior),'smooth');
 await p.waitForFunction(()=>scrollY>50&&scrollY<document.getElementById('landing-features').offsetTop-30);await finishAt('landing-features-title');
 assert.equal(await p.locator('.landing-top-nav a').first().getAttribute('aria-current'),'location');assert.equal(await p.evaluate(()=>location.hash),'#landing-features');
 await p.locator('.landing-feature-copy > a').click();await finishAt('landing-how-title');assert.equal(await p.evaluate(()=>window.navCalls.at(-1).id),'landing-how');
 await p.locator('.landing-footer a').click();await finishAt('landing-title');
 // Header second link and keyboard activation.
 await p.locator('.landing-top-nav a').nth(1).focus();await p.keyboard.press('Enter');await finishAt('landing-how-title');
 await p.locator('.landing-footer a').click();await finishAt('landing-title');
 // Mid-navigation pause cancels callbacks and native smooth scroll.
 await p.locator('.landing-top-nav a').first().click();await p.evaluate(()=>document.querySelector('.landing-motion').click());await p.waitForTimeout(1500);assert.equal(await p.locator('.buddy-landing').getAttribute('data-animated'),'false');
 await p.evaluate(()=>document.querySelector('.landing-brand').click());await finishAt('landing-title');assert.equal(await p.evaluate(()=>window.navCalls.at(-1).options.behavior),'instant');
 await p.locator('.landing-motion').click();await p.emulateMedia({reducedMotion:'reduce'});
 await p.locator('.landing-top-nav a').nth(1).click();await finishAt('landing-how-title');assert.equal(await p.evaluate(()=>window.navCalls.at(-1).options.behavior),'instant');
 assert.equal(await p.locator('#landing-how-title').evaluate(e=>e.getAnimations().length),0);
 await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:false}));dispatchEvent(new Event('settings:changed'));});await p.waitForFunction(()=>document.querySelector('.buddy-landing').dataset.animated==='false');
 await p.evaluate(()=>document.querySelector('.landing-brand').click());await finishAt('landing-title');assert.equal(await p.evaluate(()=>window.navCalls.at(-1).options.behavior),'instant');
 const out=process.env.LANDING_ANCHOR_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 for(const theme of ['dark','light']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1280,1024,768,390,320]){
   await p.setViewportSize({width,height:900});await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width}`);
   assert.equal(await p.locator('.landing-hero-copy > p').evaluate(e=>getComputedStyle(e).fontSize),'17px');assert.equal(await p.locator('.landing-hero-note').evaluate(e=>getComputedStyle(e).fontSize),'12.5px');
   for(const chip of await p.locator('.landing-art-chip').all())assert.equal(await chip.evaluate(e=>getComputedStyle(e).transform),'none','straight resting chip');
   for(const step of await p.locator('.landing-how-grid p').all())assert.equal(await step.evaluate(e=>getComputedStyle(e).fontSize),'15px');
   assert.equal(await p.locator('.landing-data-note p').evaluate(e=>getComputedStyle(e).fontSize),'13.5px');
   if(width>=1024)assert.ok(await p.locator('.landing-data-note p').evaluate(e=>e.getBoundingClientRect().height<=parseFloat(getComputedStyle(e).lineHeight)+1),'desktop disclosure single line at '+width);
   else assert.ok(await p.locator('.landing-data-note').evaluate(e=>e.scrollWidth<=e.clientWidth),'mobile wraps, no clipping');
   if(theme==='dark'){assert.equal(await p.locator('.landing-hero-copy > p').evaluate(e=>getComputedStyle(e).color),'rgb(226, 232, 240)');assert.equal(await p.locator('.landing-hero-note').evaluate(e=>getComputedStyle(e).color),'rgb(148, 163, 184)');for(const s of ['.landing-how-grid p','.landing-data-note p'])assert.equal(await p.locator(s).first().evaluate(e=>getComputedStyle(e).color),'rgb(203, 213, 225)');}
  }
  if(out){await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:`${out}/hero-${theme}.png`});await p.locator('#landing-how').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await p.screenshot({path:`${out}/steps-${theme}.png`});await p.setViewportSize({width:390,height:844});await p.screenshot({path:`${out}/steps-mobile-${theme}.png`});}
 }
 // Actual floating chips translate only, with no rotation at any keyframe.
 await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true}));dispatchEvent(new Event('settings:changed'));scrollTo({top:0,behavior:'instant'});});await p.waitForFunction(()=>document.querySelector('.landing-hero-art').dataset.inView==='true'&&document.querySelector('.buddy-landing').dataset.animated==='true');
 await p.waitForTimeout(250);for(const chip of await p.locator('.landing-art-chip').all()){assert.ok(await chip.evaluate(e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return m.b===0&&m.c===0;}));}
 assert.equal(await p.locator('.art-chip-calendar').evaluate(e=>getComputedStyle(e).animationName),'lp-chip-drift');
 await p.evaluate(()=>document.querySelector('.landing-top-nav a').click());await p.evaluate(()=>document.querySelector('.landing-login').click());await p.locator('.buddy-login').waitFor();await p.waitForTimeout(1500);assert.equal(await p.locator('.buddy-landing').count(),0,'pending navigation cleaned on unmount');
 assert.deepEqual(errors,[]);assert.ok(requests.every(r=>/^GET .*\/auth\/(me|config)$/.test(r)),JSON.stringify(requests));
 console.log('PASS native smooth anchor+arrival/focus/hash,header links+inline+back-to-top+keyboard,paused/reduced/UI-off instant,mid-nav cancel/unmount,straight drifting chips,hero17px/security12.5px/steps15px/disclosure13.5px,desktop single-line+mobile wrap320–1440 dark/light,no student reads/writes/errors');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
