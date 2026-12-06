// Synthetic account only. All mutations blocked; no live accounts/student writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:20241';
(async()=>{const browser=await chromium.launch();try{
 for(const scenario of ['animated','settings-off','os-reduce','no-svg-waapi']){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:scenario==='os-reduce'?'reduce':'no-preference'}),errors=[],writes=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(s=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:s!=='settings-off'}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');if(s==='no-svg-waapi')SVGElement.prototype.animate=undefined;},scenario);
  await page.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET'){writes.push(k);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}return r.fulfill({json:k==='auth/me'?{user:{id:983,username:'fixture',display_name:'Tài khoản minh họa',character:{version:1,kind:'human',outfit:'jacket',hair:'bun'}}}:k==='dashboard'?{profile:{},stats:{n_activities:5},totals:{},progress_rows:[]}:k==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:{}});});
  await page.goto(base,{waitUntil:'networkidle'});await page.locator('.account-chip').click();const svg=page.locator('.account-avatar-cover .character-avatar');await svg.waitFor();
  assert.equal(await page.locator('.section-banner .interactive-buddy').count(),0);
  if(scenario==='animated'){
   await page.waitForFunction(()=>document.querySelector('.account-avatar-cover .character-greeting')?.getAnimations().some(a=>a.id==='character-arrival'));
   const sequence=await svg.evaluate(svg=>{
    const body=svg.querySelector('.character-greeting'),arrival=body.getAnimations().find(a=>a.id==='character-arrival'),wave=svg.querySelector('.character-wave');arrival.pause();
    const frames=arrival.effect.getKeyframes();arrival.currentTime=0;const start=body.getBoundingClientRect(),cover=svg.closest('button').getBoundingClientRect();
    let min=Infinity;for(let t=0;t<=820;t+=20){arrival.currentTime=t;min=Math.min(min,new DOMMatrix(getComputedStyle(body).transform).m42);}
    arrival.currentTime=820;const finish=new DOMMatrix(getComputedStyle(body).transform).m42;
    return {duration:arrival.effect.getTiming().duration,start:frames[0].transform,below:start.top>=cover.bottom,min,finish,waveDelay:getComputedStyle(wave).animationDelay};
   });
   assert.equal(sequence.duration,820);assert.match(sequence.start,/translateY\(290px\)/);assert.ok(sequence.below);assert.ok(sequence.min<0,'rises above resting position before landing');assert.ok(Math.abs(sequence.finish)<.01);assert.equal(sequence.waveDelay,'0.85s','wave starts AFTER the 820ms jump');
   await page.evaluate(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));dispatchEvent(new Event('settings:changed'));});
   await page.waitForFunction(()=>document.querySelector('.account-avatar-cover svg')?.dataset.characterMotion==='off');
   assert.equal(await svg.locator('.character-greeting').evaluate(e=>e.getAnimations().length),0);assert.equal(await svg.locator('.character-greeting').evaluate(e=>getComputedStyle(e).transform),'none','cancelled entrance leaves visible static portrait');
  }else if(scenario!=='no-svg-waapi'){
   assert.equal(await svg.evaluate(e=>e.getAnimations({subtree:true}).length),0);
   assert.equal(await svg.locator('.character-greeting').evaluate(e=>getComputedStyle(e).transform),'none');
  }
  for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   const cover=await page.locator('.account-mission-avatar').boundingBox();assert.ok(cover.width>=240&&cover.height>=150);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const head=await svg.locator('.character-human > circle').first().boundingBox();assert.ok(head.y>=cover.y-1,'bun is not cropped at rest');
  }
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS large personal landscape cover/no extra whale,820ms jump from below+overshoot+landing THEN 850ms wave,mid-jump cancel/static fallback,motion-off/OS reduce/no SVG WAAPI,320–1440/no bun clipping,no errors/writes');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
