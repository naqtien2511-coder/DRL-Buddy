// Static rule data only; all browser APIs intercepted, synthetic writes only.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const regulation=JSON.parse(execFileSync('python',['-c','import json;from drl.regulation import reference;print(json.dumps(reference()))'],{encoding:'utf8'}));
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'no-preference'}),errors=[],writes=[];
  let profile={student_id:'REDESIGN_FIXTURE',semester:'HK_TEST',current_total_score:50,target_score:90,officer_role:'class_committee',officer_assessment:'completed_well',officer_score_status:'unknown',deduction_entries:[],deduction_score_status:'unknown'};
  const labels={SELF_DECLARED:'Tự khai chưa xác minh'};
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',introSound:false,pageAnim:true})));
  await page.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
  await page.route('**/api/v1/**',route=>{
   const req=route.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
   if(req.method()!=='GET'){
    if(key!=='profile')return route.fulfill({status:403,json:{detail:'Synthetic test blocks background writes'}});
    writes.push(key);profile={...profile,...req.postDataJSON()};return route.fulfill({json:{profile,score_type_labels:labels}});
   }
   const declared=profile.deduction_entries.reduce((sum,e)=>{const spec=regulation.deduction_options.find(r=>r.code===e.code);return sum+e.count*(spec.variants?.find(v=>v.value===e.variant)?.points??spec.points);},0);
   const deductions=profile.deduction_score_status==='not_included'?declared:0;
   const officer=profile.officer_score_status==='not_included'?10:0;
   const json=key==='auth/me'?{user:{id:997,username:'fixture',display_name:'Fixture',has_password:true}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile,stats:{n_activities:0},score_type_labels:labels,sync_status:{count:0},deduction_options:regulation.deduction_options,
    totals:{min:officer-deductions,max:officer-deductions,max_score:100,n_activities:0,officer_bonus:officer,deductions,declared_deductions:declared,deduction_status:profile.deduction_score_status},progress_rows:regulation.groups.map(g=>({criterion_code:g.code,name:g.name,max_score:g.max_score,pred_min:g.code==='TC_4'?officer:0,pred_max:g.code==='TC_4'?officer:0,n_activities:0}))}:key==='criteria'?{regulation,items:regulation.groups}:key==='activities'?{items:[],total:0}:{};
   return route.fulfill({json});
  });
  const go=async id=>{if(page.viewportSize().width<1024){await page.locator('[data-mobile-nav="more"]').click();await page.locator(`[data-mobile-menu="${id}"]`).click();}else if(id==='account')await page.locator('.account-chip').click();else await page.locator(`[data-nav-id="${id}"]`).click();await page.locator(`[data-page="${id}"]`).waitFor();};
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await go('account');
  const officer=page.getByTestId('officer-declaration'),deductions=page.getByTestId('deduction-declaration');
  await page.locator('.profile-card[aria-busy="false"]').waitFor();
  assert.equal(await officer.getAttribute('open'),null);assert.equal(await deductions.getAttribute('open'),null);
  await officer.locator('summary').click();
  assert.ok(await officer.evaluate(e=>e.getAnimations().some(a=>a.playState==='running')),'opens with actual height animation');
  await page.waitForTimeout(340);await officer.locator('summary').click();
  assert.equal(await officer.evaluate(e=>e.open),true,'native stays open while closing');
  assert.ok(await officer.evaluate(e=>e.getAnimations().some(a=>a.playState==='running')),'closing animated');
  await page.waitForTimeout(340);assert.equal(await officer.evaluate(e=>e.open),false);
  await officer.locator('summary').click();await page.waitForTimeout(50);await officer.locator('summary').click();await page.waitForTimeout(50);await officer.locator('summary').click();await page.waitForTimeout(350);
  assert.equal(await officer.evaluate(e=>e.open),true,'rapid interruption settles open');
  await page.getByLabel('Trạng thái điểm cán bộ',{exact:true}).selectOption('not_included');
  await deductions.locator('summary').click();await page.waitForTimeout(340);
  await page.getByLabel('Chọn điểm trừ 6.1',{exact:true}).check();
  await page.getByLabel('Tăng số lần 6.1',{exact:true}).click();
  await page.getByLabel('Chọn điểm trừ 6.4',{exact:true}).check();
  await page.getByLabel('Trường hợp 6.4',{exact:true}).selectOption('report');
  await page.getByLabel('Trạng thái điểm trừ',{exact:true}).selectOption('not_included');
  assert.match(await deductions.innerText(),/trừ 20đ vào dự kiến/);
  const out='/home/user/.cache/regulation-redesign';fs.mkdirSync(out,{recursive:true});
  for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:1100});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`account no overflow ${theme}/${width}`);
   const zone=page.locator('.sync-dropzone'),rect=await zone.boundingBox();assert.ok(rect.height>=230,'longer JSON target');
   assert.ok(await officer.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'officer not clipped');
   assert.ok(await deductions.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'deductions not clipped');
   if([1440,390].includes(width)){await officer.scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/account-${theme}-${width}.png`,fullPage:true});}
  }
  await page.setViewportSize({width:1440,height:1100});await page.locator('.profile-save').click();await page.waitForTimeout(150);
  assert.equal(profile.current_total_score,50);assert.equal(profile.deduction_entries[0].count,2);
  await go('dashboard');await page.getByTestId('deduction-forecast').waitFor();
  assert.match(await page.getByTestId('deduction-forecast').innerText(),/Đã trừ 20đ/);
  assert.match(await page.locator('.hero-forecast-value strong').innerText(),/−10|-10/);
  assert.equal(await page.locator('.forecast-empty').count(),0);
  await go('criteria');await page.locator('.unified-regulation').waitFor();
  assert.equal(await page.locator('.regulation-group').count(),6,'one catalog, five groups plus deductions');
  assert.equal(await page.getByText('Danh mục đang lưu',{exact:true}).count(),0,'no duplicate catalog');
  const search=page.getByPlaceholder('Tìm mã, tên tiêu chí hoặc minh chứng…');
  await search.fill('4.7');assert.equal(await page.locator('.regulation-group').count(),1);assert.match(await page.locator('.regulation-rules').innerText(),/Ban cán sự/);
  await search.fill('');await page.getByRole('button',{name:'Điểm trừ',exact:true}).click();assert.equal(await page.locator('.regulation-group').count(),1);
  await page.locator('.regulation-group summary').click();await page.waitForTimeout(340);assert.match(await page.locator('.regulation-rules').innerText(),/6.7/);
  for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:1100});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`criteria no overflow ${theme}/${width}`);
   if(width===1440)await page.screenshot({path:`${out}/criteria-${theme}.png`});
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('.regulation-group summary').click();assert.equal(await page.locator('.regulation-group').evaluate(e=>e.open),false);assert.equal(await page.locator('.regulation-group').evaluate(e=>e.getAnimations().length),0);
  await page.setViewportSize({width:1440,height:1100});await go('account');await page.locator('.profile-card[aria-busy="false"]').waitFor();await deductions.locator('summary').click();
  assert.equal(await page.getByLabel('Số lần 6.1',{exact:true}).inputValue(),'2');
  await page.getByLabel('Trạng thái điểm trừ',{exact:true}).selectOption('included');await page.locator('.profile-save').click();await page.waitForTimeout(100);await go('dashboard');await page.getByTestId('deduction-forecast').waitFor();assert.match(await page.getByTestId('deduction-forecast').innerText(),/không trừ lại/);
  assert.match(await page.locator('.hero-forecast-value strong').innerText(),/^10$/);
  assert.deepEqual(errors,[]);assert.deepEqual(writes,['profile','profile']);
  console.log('PASS unified catalog, real open+close/reversal/reduced motion, taller JSON, deductions selection+count+variant+restore+no double subtraction,320–1440/light+dark; synthetic APIs only');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
