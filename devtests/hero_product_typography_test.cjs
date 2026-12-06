// Typography + responsive contract. Synthetic APIs only; personal writes blocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],writes=[];let signedIn=false;
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{
  const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){writes.push(key);return r.fulfill({status:403,json:{detail:'Blocked synthetic write'}});}
  const json=key==='auth/me'?{user:signedIn?{id:902,username:'fixture',display_name:'Bạn kiểm thử'}:null}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile:{student_id:'00000002',semester:'HK1_2026_2027',target_score:90},sync_status:{count:1},stats:{n_activities:1,n_posts:1},totals:{},progress_rows:[]}:key==='activities'?{items:[{id:1,title:'Hoạt động kiểm thử cách trình bày văn bản',label:'POTENTIAL_DRL',preview:'Nội dung minh họa kiểm thử, không phải bản ghi sinh viên thật.'}],total:1}:key==='crawler/sources'?{sources:[{id:1,name:'Nguồn minh họa',source_type:'ctsv_api',url:'https://example.test',enabled:1}],stats:{n_posts:1}}:key==='criteria'?{items:[]}:key==='schedule'?{items:[]}:key.startsWith('schedule/')?{html:'<div class="fixture-calendar">Lịch thử nghiệm</div>'}:{};
  return r.fulfill({json});
 });
 const base=process.env.BASE_URL||'http://127.0.0.1:20241';
 await p.goto(base,{waitUntil:'networkidle'});await p.locator('.buddy-landing').waitFor();
 const measure=selector=>p.locator(selector).first().evaluate(e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return{size:parseFloat(s.fontSize),line:parseFloat(s.lineHeight),weight:+s.fontWeight,color:s.color,width:b.width,x:b.x,right:b.right,y:b.y,bottom:b.bottom,scroll:e.scrollWidth,client:e.clientWidth};});
 for(const theme of ['dark','light']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1920,1568,1440,1280,1200,1100,1024,768,767,390,360,320]){
   await p.setViewportSize({width,height:1000});await p.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0);});
   const title=await measure('#landing-title'),sub=await measure('.landing-hero-copy > p'),hero=await measure('.landing-hero');
   assert.ok(title.size>=(width>=768?44:30)&&title.size<=48,`${width}: H1 ${title.size}`);
   assert.ok(Math.abs(title.line/title.size-(width>=768?1.1:1.12))<.01);assert.equal(title.weight,800);
   assert.ok(sub.size===16);assert.ok(sub.width<=511);assert.ok(sub.scroll<=sub.client+1,'subtitle no clipping');
   if(width>=1200)assert.ok(hero.width/width<=.805&&hero.width/width>=.66,'broad80% hero capped1280');
   if(theme==='dark'){assert.equal(title.color,'rgb(255, 255, 255)');assert.equal(sub.color,'rgb(203, 213, 225)');assert.equal((await measure('#landing-title > span')).color,'rgb(79, 209, 197)');}
   for(const sel of ['.landing-primary','.landing-secondary','.landing-guest-entry','.landing-login']){const b=await measure(sel);assert.equal(b.size,sel==='.landing-login'?16:15);assert.ok(b.x>=0&&b.right<=width+1,`${sel} in viewport ${width}`);}
   assert.ok(title.scroll<=title.client+1,`H1 no clip ${width}`);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`landing no overflow ${width}`);
   const header=await measure('.landing-header');assert.ok(title.y>=header.bottom,'title clears navbar');
   if(width>=1200){assert.ok(await p.locator('.landing-hero-copy').evaluate(e=>parseFloat(getComputedStyle(e).left)>=68),'desktop copy right offset');assert.equal((await measure('.landing-top-nav a')).size,16);assert.equal(await p.locator('.landing-hero-whale').evaluate(e=>parseFloat(getComputedStyle(e).width)),340);}
   if([1440,390].includes(width))await p.screenshot({path:`/home/user/previews/Buddy-hero-readable-${theme}-${width}.png`});
  }
 }
 signedIn=true;await p.setViewportSize({width:1440,height:1000});await p.reload({waitUntil:'networkidle'});await p.locator('.dashboard-hero').waitFor();
 const ids=['dashboard','crawler','ingest','warehouse','schedule','pathway','criteria','ml','settings','account'];
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1024,768,390,320]){
   await p.setViewportSize({width,height:1000});
   for(const id of ids){
    if(width<1024){await p.locator('[data-mobile-nav="more"]').click();await p.locator(`[data-mobile-menu="${id}"]`).click();}
    else if(id==='account')await p.locator('.account-chip').click();else await p.locator(`[data-nav-id="${id}"]`).click();
    await p.locator(`[data-page="${id}"]`).waitFor();await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}/${width}/${id}: no overflow`);
    if(width>=1024){const s=await measure('.sidebar-nav-item .nav-label');assert.equal(s.size,16);assert.equal(s.weight,600);assert.ok(s.scroll<=s.client+1,'sidebar no truncation');}
    const banner=await measure(id==='dashboard'?'.dashboard-hero':'.section-banner');assert.ok(Math.abs(banner.y-(width>=1024?92:68))<1,'preserve outer top inset');
    const notes=await p.locator(`[data-page="${id}"] .workspace-note, [data-page="${id}"] .studio-footnote, [data-page="${id}"] .profile-field-hint, [data-page="${id}"] .sync-storage-note`).all();
    for(const el of notes)if(await el.isVisible())assert.ok(await el.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=12.5),`${id}: readable note`);
    if(id==='warehouse'){assert.equal((await measure('.warehouse-search input')).size,width<=767?16:14);assert.equal((await measure('.warehouse-results-heading p')).size,12.5);if(width>=768)assert.equal((await measure('.section-banner .page-subtitle')).size,14);}
    if(theme==='dark'&&width===1440&&['crawler','ingest','warehouse','account'].includes(id))await p.screenshot({path:`/home/user/previews/Buddy-type-${id}.png`});
   }
  }
 }
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('PASS hero44–48 desktop/30–40mobile800/1.1/white+teal, subtitle16/slate300/max510, CTA15/navbar16, 80% hero, all10routes sidebar16/600+body14/notes12.5, light/dark320–1920,no clipping/overflow/errors/writes,preserve92/68px top gap');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
