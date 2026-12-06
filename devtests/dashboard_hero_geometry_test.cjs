// API-gated synthetic fixtures. Tests geometry, not merely stable DOM identity.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:20241';
const geometry=page=>page.locator('.dashboard-hero').evaluate(hero=>({text:hero.querySelector('.hero-message').textContent,parts:Object.fromEntries(['.dashboard-hero','.hero-greeting','.hero-message','.dashboard-next-step','.dashboard-explore-cta','.dashboard-progress-link','.interactive-buddy'].map(selector=>{const n=selector==='.dashboard-hero'?hero:hero.querySelector(selector),r=n.getBoundingClientRect();return[selector,{x:r.x,y:r.y,width:r.width,height:r.height}];}))}));
function unchanged(before,after,label){assert.equal(after.text,before.text,`${label}: banner description must not depend on arriving counters`);for(const [selector,box]of Object.entries(before.parts))for(const key of ['x','y','width','height'])assert.ok(Math.abs(after.parts[selector][key]-box[key])<=.5,`${label} ${selector}.${key}: ${box[key]} → ${after.parts[selector][key]}`);}
(async()=>{const browser=await chromium.launch();try{
 const errors=[],writes=[];
 const scenarios=[{name:'partial/count2',collapsed:false,profile:{target_score:90},sync:0,count:2},{name:'saved-collapse→complete',collapsed:true,profile:{target_score:90},sync:1,count:123456},{name:'expanded→complete',collapsed:false,profile:{target_score:90},sync:1,count:0}];
 for(const theme of ['dark','light'])for(const width of [1440,1568,1280,1024,768,640,390,320])for(const scenario of scenarios){
  const p=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});let pending=[],hold=true,count=scenario.count;
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(({theme,collapsed})=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false}));sessionStorage.setItem('drl_quick_start_collapsed_v1',collapsed?'1':'0');sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},{theme,collapsed:scenario.collapsed});
  await p.route('**/api/v1/**',async r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET'){writes.push(k);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}if(k==='dashboard'&&hold)await new Promise(resolve=>pending.push(resolve));return r.fulfill({json:k==='auth/me'?{user:{id:981,username:'fixture',display_name:'Harry Cooper (Tên minh họa)'}}:k==='dashboard'?{profile:scenario.profile,sync_status:{count:scenario.sync},stats:{n_completed:count,n_activities:5,n_posts:24},totals:{},progress_rows:[]}:k==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:k==='schedule'?{items:[]}:{}});});
  await p.goto(base,{waitUntil:'domcontentloaded'});await p.locator('.dashboard-hero').waitFor();await p.evaluate(()=>document.fonts.ready);assert.equal(await p.locator('.dashboard-flow').getAttribute('data-dashboard-state'),'loading');const initial=await geometry(p);await p.evaluate(()=>window.__hero=document.querySelector('.dashboard-hero'));
  hold=false;pending.splice(0).forEach(resolve=>resolve());await p.waitForFunction(()=>document.querySelector('.dashboard-flow')?.dataset.dashboardState==='ready');
  const label=`${theme}/${width}/${scenario.name}`;unchanged(initial,await geometry(p),label);assert.ok(await p.evaluate(()=>document.querySelector('.dashboard-hero')===window.__hero));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Later inventory refreshes must not replace copy or reflow the banner either.
  count=9999999;await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.waitForFunction(()=>document.querySelector('[data-stat="n_completed"] .summary-value')?.textContent==='9999999');unchanged(initial,await geometry(p),`${label}/refresh`);
  // Collapsing/restoring only changes the content BELOW the banner.
  const collapse=p.getByRole('button',{name:'Thu gọn',exact:true}),restore=p.getByRole('button',{name:'Mở Bắt đầu nhanh',exact:true});
  if(await collapse.count()){await collapse.click();unchanged(initial,await geometry(p),`${label}/collapse`);await restore.click();unchanged(initial,await geometry(p),`${label}/restore`);}
  await p.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);console.log('PASS exact hero/title/description/CTA/mascot boxes before→after delayed data and refresh,static copy despite counts,partial/complete/saved-collapse states,fold+restore,light/dark320–1568,no overflow/errors/writes (48 fixture combinations)');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
