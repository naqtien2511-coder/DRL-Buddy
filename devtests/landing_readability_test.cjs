// Landing finishing: mocked auth/data only. New CTA paths use real UI handlers.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET')writes.push(k);return r.fulfill({json:k==='auth/me'?{user:null}:k==='auth/config'?{google_ready:false}:k==='activities'?{items:[{id:1,title:'Fixture'}],total:1}:k==='dashboard'?{profile:{},stats:{n_activities:1},totals:{},progress_rows:[]}:{}});});
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.buddy-landing').waitFor();
 await p.locator('.picture-activities').scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>document.querySelector('.landing-feature-row').dataset.inView==='true');
 await p.waitForFunction(()=>document.querySelector('.picture-activities').getAnimations({subtree:true}).every(a=>a.playState!=='running'));
 // Inspect CSS keyframes too, since finished animations deliberately release transforms.
 assert.ok(await p.evaluate(()=>Array.from(document.styleSheets).flatMap(s=>Array.from(s.cssRules)).filter(r=>['lp-ticket-hello','lp-ticket-second'].includes(r.name)).every(r=>!r.cssText.includes('rotate'))));
 for(const card of await p.locator('.landing-demo-ticket').all()){
  assert.equal(await card.evaluate(e=>getComputedStyle(e).transform),'none','settled ticket untransformed for sharp text');
  const rotated=await card.evaluate(e=>e.getAnimations().some(a=>a.effect.getKeyframes().some(f=>{const m=new DOMMatrix(f.transform==='none'?undefined:f.transform);return Math.abs(m.b)>.001||Math.abs(m.c)>.001;})));
  assert.equal(rotated,false,'ticket entrance translates without rotation');
 }
 const out=process.env.LANDING_READABILITY_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 for(const theme of ['dark','light']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1024,768,390,320]){
   await p.setViewportSize({width,height:1000});await p.locator('.landing-intro-cta').scrollIntoViewIfNeeded();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width} no overflow`);
   const intro=p.locator('.landing-features > .landing-section-intro');
   assert.equal(await intro.locator(':scope > p').evaluate(e=>getComputedStyle(e).fontSize),width>=768?'18px':'17px');
   for(const row of await p.locator('.landing-feature-row').all().then(rows=>rows.slice(0,2))){
    assert.equal(await row.locator('.landing-feature-copy > p').evaluate(e=>getComputedStyle(e).fontSize),width>=768?'17px':'16px');
    const heading=await row.locator('.landing-feature-copy > h3').evaluate(e=>({size:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight}));
    assert.equal(heading.size,width>=768?'34px':'30px');assert.equal(heading.weight,'700');
   }
   const copy=await intro.locator(':scope > p').boundingBox(),buttons=await intro.locator('button').all();
   assert.deepEqual(await intro.locator('button').allTextContents(),['Bắt đầu ngay','Xem thử bản demo']);
   for(const btn of buttons){const box=await btn.boundingBox();assert.ok(box.y>=copy.y+copy.height,'actions below exact requested line');assert.ok(box.width>0&&box.x>=0&&box.x+box.width<=width);}
   if(theme==='dark'){
    assert.equal(await intro.locator(':scope > p').evaluate(e=>getComputedStyle(e).color),'rgb(203, 213, 225)');
    for(const row of await p.locator('.landing-feature-row').all().then(rows=>rows.slice(0,2)))assert.equal(await row.locator('.landing-feature-copy > p').evaluate(e=>getComputedStyle(e).color),'rgb(203, 213, 225)');
   }else assert.equal(await intro.locator(':scope > p').evaluate(e=>getComputedStyle(e).color),'rgb(88, 112, 123)','light theme retains darker readable text');
  }
  if(out){await p.setViewportSize({width:1440,height:1000});await p.locator('#landing-features').evaluate(e=>scrollTo({top:e.offsetTop+25,behavior:'instant'}));await p.waitForTimeout(1000);await p.screenshot({path:`${out}/landing-refined-${theme}.png`});await p.setViewportSize({width:390,height:844});await p.locator('.landing-intro-cta').scrollIntoViewIfNeeded();await p.screenshot({path:`${out}/landing-refined-mobile-${theme}.png`});}
 }
 assert.deepEqual(writes,[],'readability and viewing CTAs do not mutate');
 await p.locator('[data-landing-action="intro-start"]').click();await p.getByRole('heading',{name:'Tạo tài khoản',exact:true}).waitFor();await p.keyboard.press('Escape');await p.locator('.buddy-landing').waitFor();await p.waitForFunction(()=>document.activeElement.dataset.landingAction==='intro-start');
 await p.locator('[data-landing-action="intro-demo"]').click();await p.locator('.account-toolbar').waitFor();await p.locator('.quick-start-checklist').waitFor();assert.equal(await p.locator('.buddy-landing').count(),0);assert.equal(await p.evaluate(()=>scrollY),0,'demo enters guest dashboard at top');assert.deepEqual(writes,[]);
 await p.reload({waitUntil:'networkidle'});await p.locator('.buddy-landing').waitFor();
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('.picture-activities').scrollIntoViewIfNeeded();for(const card of await p.locator('.landing-demo-ticket').all())assert.equal(await card.evaluate(e=>getComputedStyle(e).transform),'none');
 assert.deepEqual(errors,[]);console.log('PASS straight tickets including entrance keyframes/reduced motion,brighter dark intro+01+02/preserved light contrast,new adjacent CTA placement320–1440,real registration+return focus,guest demo+top+reload,no writes/errors');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
