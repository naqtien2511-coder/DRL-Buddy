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
  let profile={student_id:'REDESIGN_FIXTURE',semester:'HK_TEST',current_total_score:57,target_score:90,officer_role:'class_committee',officer_assessment:'completed_well',officer_score_status:'unknown',deduction_entries:[],deduction_score_status:'unknown'};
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
   const json=key==='auth/me'?{user:{id:997,username:'fixture',display_name:'Fixture',has_password:true}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile,goal_forecast:{group4_current:20},stats:{n_activities:0},score_type_labels:labels,sync_status:{count:0},deduction_options:regulation.deduction_options,
    totals:{min:officer-deductions,max:officer-deductions,max_score:100,n_activities:0,officer_bonus:officer,deductions,declared_deductions:declared,deduction_status:profile.deduction_score_status},progress_rows:regulation.groups.map(g=>({criterion_code:g.code,name:g.name,max_score:g.max_score,pred_min:g.code==='TC_4'?officer:0,pred_max:g.code==='TC_4'?officer:0,n_activities:0}))}:key==='criteria'?{regulation,items:regulation.groups}:key==='activities'?{items:[],total:0}:{};
   return route.fulfill({json});
  });
  const go=async id=>{if(page.viewportSize().width<1024){await page.locator('[data-mobile-nav="more"]').click();await page.locator(`[data-mobile-menu="${id}"]`).click();}else if(id==='account')await page.locator('.account-chip').click();else await page.locator(`[data-nav-id="${id}"]`).click();await page.locator(`[data-page="${id}"]`).waitFor();};
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await go('account');
  const goal=page.locator('.score-completion'),officer=page.getByTestId('officer-declaration'),deductions=page.getByTestId('deduction-declaration');
  const score=async expected=>{await page.waitForFunction(n=>document.querySelector('.score-completion')?.dataset.goalScore===String(n),expected);};
  const settle=()=>page.waitForTimeout(1400);
  const status=()=>page.getByLabel('Trạng thái điểm trừ',{exact:true});
  const out='/home/user/.cache/score-policy';fs.mkdirSync(out,{recursive:true});
  await page.locator('.profile-card[aria-busy="false"]').waitFor();await score(57);
  await officer.locator('summary').click();await page.waitForTimeout(340);
  await page.getByLabel('Trạng thái điểm cán bộ',{exact:true}).selectOption('not_included');await score(62);await settle();
  assert.match(await goal.innerText(),/Đã áp trần nhóm 4/);
  await deductions.locator('summary').click();await page.waitForTimeout(340);
  await page.getByLabel('Chọn điểm trừ 6.1',{exact:true}).check();await page.getByLabel('Số lần 6.1',{exact:true}).fill('7');
  await status().selectOption('not_included');await score(27);
  assert.equal(await goal.locator('.score-loss-trail').count(),1,'removed progress has a visible trail');
  assert.equal(await goal.locator('.score-change.is-negative').count(),1);
  assert.ok(await goal.locator('.score-loss-trail').evaluate(e=>e.getAnimations().some(a=>a.playState==='running')));
  await goal.scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/deduction-in-motion.png`});await settle();
  assert.equal(await goal.locator('.score-numbers strong').innerText(),'27');
  const baseInput=page.getByLabel('Điểm hiện tại',{exact:true});
  assert.equal(await baseInput.inputValue(),'57','draft adjustments leave school base alone');
  // A confirmed NOT_INCLUDED draft remains responsive when changing count/type.
  await page.getByLabel('Tăng số lần 6.1',{exact:true}).click();await score(22);
  await page.getByLabel('Giảm số lần 6.1',{exact:true}).click();await score(27);
  await page.getByLabel('Tăng số lần 6.1',{exact:true}).click();await score(22);
  await page.getByLabel('Tăng số lần 6.1',{exact:true}).click();await score(17);await settle();
  assert.equal(await goal.locator('.score-numbers strong').innerText(),'17','rapid interruptions settle exactly');
  await status().selectOption('included');await score(62);await settle();
  await status().selectOption('unknown');await score(62);
  await status().selectOption('not_included');await score(17);
  // The settings toggle and OS preference both suppress decoration and interpolation.
  await page.emulateMedia({reducedMotion:'reduce'});await settle();
  await page.getByLabel('Số lần 6.1',{exact:true}).fill('14');await score(-8);
  assert.equal(await goal.locator('.score-numbers strong').innerText(),'-8');
  assert.equal(await goal.locator('.score-loss-trail').count(),0);
  assert.equal(await goal.getByRole('progressbar').getAttribute('aria-valuenow'),'0');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('drl_settings'));localStorage.setItem('drl_settings',JSON.stringify({...s,pageAnim:false}));window.dispatchEvent(new Event('settings:changed'));});
  await page.getByLabel('Số lần 6.1',{exact:true}).fill('7');await score(27);
  assert.equal(await goal.locator('.score-change').count(),0);
  assert.equal(await goal.locator('.score-numbers strong').innerText(),'27');
  // Included status must not be silently carried to newly edited entries.
  await status().selectOption('included');await page.getByLabel('Số lần 6.1',{exact:true}).fill('8');
  assert.equal(await status().inputValue(),'unknown');await score(62);
  await status().selectOption('not_included');await score(22);
  for(const theme of ['light','dark'])for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:1100});await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no horizontal overflow ${theme}/${width}`);
    await goal.scrollIntoViewIfNeeded();
    const bounds=await goal.boundingBox();assert.ok(bounds.width>200);
    if([1440,390].includes(width))await goal.screenshot({path:`${out}/goal-${theme}-${width}.png`});
  }
  await page.setViewportSize({width:1440,height:1100});
  await page.locator('.profile-save').click();await page.waitForTimeout(100);
  assert.equal(profile.current_total_score,57);assert.equal(profile.deduction_entries[0].count,8);
  await baseInput.fill('');await score('');assert.equal(await goal.locator('.score-numbers strong').innerText(),'—');
  assert.match(await goal.innerText(),/Nhập điểm hiện tại/);
  assert.deepEqual(errors,[]);assert.equal(writes.length,1);
  console.log('PASS live capped officer goal, deduction trail+counter, rapid edits, unknown/included, no double count, no base, negative score, OS/settings motion,320–1440 light/dark; synthetic APIs only');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
