// Synthetic identities only. Every mutation is blocked; this test never saves.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'}),errors=[],writes=[];
 const out=process.env.COMPANION_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 const fullName='Harry Cooper (Quang Tiến)';
 await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET'){writes.push(k);return r.fulfill({status:403,json:{detail:'Blocked synthetic mutation'}});}return r.fulfill({json:k==='auth/me'?{user:{id:987,username:'fixture',display_name:fullName,email:'long.synthetic.address@example.test',google_linked:true,character:{version:1,kind:'human',outfit:'jacket'}}}:k==='dashboard'?{profile:{student_id:'12345678',semester:'HK1_2026',full_name:'',target_score:90},sync_status:{count:0},stats:{n_activities:5},totals:{},progress_rows:[]}:k==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:{}});});
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.account-chip').click();await p.locator('.profile-card:not(.profile-is-loading)').waitFor();
 assert.equal(await p.locator('.account-shortcuts').count(),0);
 assert.deepEqual(await p.locator('.account-mission-steps a').evaluateAll(a=>a.map(n=>n.hash)),['#account-profile','#account-sync','#account-goal']);
 assert.equal(await p.locator('.profile-name-accept').innerText(),'Gợi ý');assert.equal(await p.locator('.profile-name-row input').getAttribute('placeholder'),'Harry Cooper');assert.equal(await p.locator('.profile-name-row input').getAttribute('title'),fullName);
 await p.locator('.profile-name-accept').click();assert.equal(await p.locator('.profile-name-row input').inputValue(),fullName);assert.deepEqual(writes,[]);
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1280,1024,768,390,320]){
   await p.setViewportSize({width,height:900});await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   const box=await p.locator('.account-mission-avatar').boundingBox(),portrait=await p.locator('.account-mission-avatar > svg').boundingBox();
   assert.equal(await p.locator('.section-banner .interactive-buddy').count(),0,'no extra whale beside personal cover');
   assert.ok(box.width>=240&&box.height>=150,'large landscape profile cover');assert.ok(portrait.width>=160,'large character, not 72px thumbnail');assert.ok(box.x>=0&&box.x+box.width<=width);
   assert.equal((await p.locator('.account-chip-avatar').boundingBox()).width,36);
   assert.equal(await p.locator('.account-chip-subtitle').innerText(),'Tài khoản ĐRL Buddy');
   assert.ok(await p.locator('.account-chip-subtitle').evaluate(e=>e.scrollWidth<=e.clientWidth),`subtitle has room at ${theme}/${width}: ${JSON.stringify(await p.locator('.account-chip-subtitle').evaluate(e=>({w:e.clientWidth,s:e.scrollWidth,font:getComputedStyle(e).fontSize})))}`);
   for(const link of await p.locator('.account-mission-steps a').all())assert.ok(await link.isVisible());
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width===1440)assert.ok((await p.locator('.section-banner').boundingBox()).height<=360);
   if(out&&[1440,390,320].includes(width))await p.screenshot({path:`${out}/account-${theme}-${width}.png`});
  }
 }
 await p.emulateMedia({reducedMotion:'reduce'});
 for(const id of ['account-profile','account-sync','account-goal']){
  const link=p.locator(`.account-mission-steps a[href="#${id}"]`);await link.focus();await p.keyboard.press('Enter');
  assert.equal(new URL(p.url()).hash,`#${id}`);assert.equal(await link.getAttribute('aria-current'),'location');
  if(id==='account-goal')assert.ok(await p.locator('.profile-goal-input').evaluate(e=>document.activeElement===e));else assert.equal(await p.evaluate(()=>document.activeElement.id),id);
 }
 await p.locator('.account-security-jump').click();assert.equal(await p.evaluate(()=>document.activeElement.id),'account-login');
 await p.setViewportSize({width:1440,height:900});await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{document.documentElement.dataset.theme='dark';scrollTo({top:0,behavior:'instant'});});await p.locator('.account-mission-avatar').click();const editor=p.locator('.character-editor');await editor.waitFor();
 const subtitle=editor.locator('.character-stage-name span');assert.equal(await subtitle.innerText(),'Bạn hoạt hình · xem trước trực tiếp');assert.deepEqual(await subtitle.evaluate(e=>({size:getComputedStyle(e).fontSize,color:getComputedStyle(e).color})),{size:'12px',color:'rgb(148, 163, 184)'});
 for(const option of await editor.locator('.character-option').all())assert.deepEqual(await option.evaluate(e=>({size:getComputedStyle(e).fontSize,color:getComputedStyle(e).color})),{size:'12px',color:'rgb(203, 213, 225)'});
 await editor.getByRole('button',{name:'Trang phục',exact:true}).click();
 for(const outfit of ['Áo phông','Áo hoodie','Áo khoác']){
  // Catalog labels are checked explicitly below, without changing saved data.
  const button=editor.getByRole('button',{name:outfit,exact:true});await button.click();
  const svg=editor.locator('.character-stage > svg');
  for(const angle of [-10,0,7]){
   const geometry=await svg.evaluate((svg,angle)=>{
    for(const node of svg.querySelectorAll('*'))node.style.animation='none';
    const wave=svg.querySelector('.character-wave');wave.style.transform=`rotate(${angle}deg)`;
    const origin=getComputedStyle(wave).transformOrigin;
    const point=new DOMPoint(234,238),moving=point.matrixTransform(wave.getCTM()),fixed=point.matrixTransform(wave.parentElement.getCTM());
    const hand=wave.querySelector('.character-hand').getBoundingClientRect(),bounds=svg.getBoundingClientRect();
    return {origin,error:Math.hypot(moving.x-fixed.x,moving.y-fixed.y),handInside:hand.x>=bounds.x&&hand.x+hand.width<=bounds.x+bounds.width};
   },angle);
   assert.equal(geometry.origin,'234px 238px');assert.ok(geometry.error<.01,'elbow never separates while rotating');assert.ok(geometry.handInside,'waving hand not clipped');
   if(out)await svg.screenshot({path:`${out}/arm-${outfit==='Áo khoác'?'jacket':outfit==='Áo hoodie'?'hoodie':'tee'}-${angle}.png`});
  }
 }
 p.once('dialog',d=>d.accept());await p.keyboard.press('Escape');assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('PASS large personal cover/no extra whale/36px toolbar,light+dark320–1440,short nonclipped subtitle,compact explicit Google hint/no save,3 visible hero anchors+keyboard+goal focus+security,12px creator captions/exact dark colors,3 outfits×3 wave poses/fixed elbow/no hand clipping,no runtime errors or writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
