// Save -> visible scroll destination -> animation. Synthetic API only.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs');
const regulation=JSON.parse(execFileSync('python',['-c','import json;from drl.regulation import reference;print(json.dumps(reference()))'],{encoding:'utf8'}));
(async()=>{const {profileGoalForecast}=await import('../frontend/src/components/profileGoalForecast.mjs');const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'}),errors=[],writes=[];
 let profile={student_id:'SAVE_FIXTURE',semester:'HK_TEST',current_total_score:57,target_score:90,officer_role:'class_committee',officer_assessment:'completed_well',officer_score_status:'unknown',deduction_entries:[],deduction_score_status:'unknown'},fail=false;
 const goal=()=>({...profileGoalForecast(profile,regulation.deduction_options,20),group4_current:20});
 const labels={SELF_DECLARED:'Tự khai chưa xác minh'};
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true,introSound:false}));window.__goalEvents=[];new MutationObserver(m=>{for(const event of m)if(event.type==='attributes'&&event.attributeName==='data-goal-score'){const e=event.target,r=e.getBoundingClientRect();window.__goalEvents.push({score:e.dataset.goalScore,y:r.y,bottom:r.bottom,height:innerHeight,value:e.querySelector('.score-numbers strong')?.innerText});}}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-goal-score']});});
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/v1/**',async route=>{const req=route.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
  if(req.method()!=='GET'){
   if(key!=='profile')return route.fulfill({status:403,json:{detail:'No writes outside fixture profile'}});
   writes.push(req.postDataJSON());await new Promise(r=>setTimeout(r,150));
   if(fail)return route.fulfill({status:500,json:{detail:'Lưu chưa thành công'}});
   profile={...profile,...req.postDataJSON()};return route.fulfill({json:{profile,goal_forecast:goal(),score_type_labels:labels}});
  }
  const json=key==='auth/me'?{user:{id:997,username:'fixture',display_name:'Fixture',has_password:true}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile,goal_forecast:goal(),score_type_labels:labels,deduction_options:regulation.deduction_options,sync_status:{count:0},stats:{},totals:{},progress_rows:[]}:key==='activities'?{items:[],total:0}:{};
  return route.fulfill({json});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.account-chip').click();await p.locator('.profile-card[aria-busy="false"]').waitFor();
 const g=p.locator('.score-completion'),deductions=p.getByTestId('deduction-declaration'),officer=p.getByTestId('officer-declaration');
 const expectScore=async n=>{await p.waitForFunction(n=>document.querySelector('.score-completion')?.dataset.goalScore===String(n),n);};
 const save=async expected=>{await p.locator('.profile-save').click();await expectScore(expected);const rect=await g.boundingBox();assert.ok(rect.y>=50&&rect.y+rect.height<=900,'score visible BEFORE changed target starts');await p.waitForTimeout(1450);};
 await expectScore(57);await p.evaluate(()=>window.__originalGoal=document.querySelector('.score-completion'));
 await officer.locator('summary').click();await p.waitForTimeout(330);await p.getByLabel('Trạng thái điểm cán bộ',{exact:true}).selectOption('not_included');
 await expectScore(57);assert.match(await p.locator('.goal-pending-note').innerText(),/chưa lưu/);await save(62);
 assert.equal(await p.evaluate(()=>window.__originalGoal===document.querySelector('.score-completion')),true,'background refresh must not remount/replay goal');
 await deductions.locator('summary').click();await p.waitForTimeout(330);await p.getByLabel('Chọn điểm trừ 6.1',{exact:true}).check();await p.getByLabel('Số lần 6.1',{exact:true}).fill('7');await p.getByLabel('Trạng thái điểm trừ',{exact:true}).selectOption('not_included');
 await expectScore(62);await p.locator('.profile-save').click();await expectScore(27);
 assert.equal(await g.locator('.score-loss-trail').count(),1);assert.equal(await g.locator('.score-change.is-negative').count(),1);
 const dir='/home/user/.cache/reading-plan';fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:`${dir}/saved-score-animation.png`});await p.waitForTimeout(1450);
 assert.equal(await g.locator('.score-numbers strong').innerText(),'27');assert.equal(await p.getByLabel('Điểm hiện tại',{exact:true}).inputValue(),'57');
 await p.getByLabel('Tăng số lần 6.1',{exact:true}).click();await p.getByLabel('Tăng số lần 6.1',{exact:true}).click();await expectScore(27);await save(17);
 // Failure leaves score untouched and never initiates a scroll/replay.
 fail=true;await p.getByLabel('Tăng số lần 6.1',{exact:true}).click();await p.locator('.profile-save').click();await p.waitForTimeout(450);await expectScore(17);assert.equal(await g.locator('.score-change').count(),0);fail=false;
 await p.emulateMedia({reducedMotion:'reduce'});await save(12);assert.equal(await g.locator('.score-change').count(),0);assert.equal(await g.locator('.score-loss-trail').count(),0);
 await p.getByLabel('Trạng thái điểm trừ',{exact:true}).selectOption('included');await expectScore(12);await save(62);
 await p.getByLabel('Điểm hiện tại',{exact:true}).fill('');await expectScore(62);await p.locator('.profile-save').click();await expectScore('');assert.match(await g.innerText(),/Nhập điểm hiện tại/);
 await p.setViewportSize({width:390,height:900});await p.emulateMedia({reducedMotion:'no-preference'});
 await p.getByLabel('Điểm hiện tại',{exact:true}).fill('57');await p.getByLabel('Trạng thái điểm cán bộ',{exact:true}).selectOption('not_included');await save(62);
 await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('drl_settings'));localStorage.setItem('drl_settings',JSON.stringify({...s,pageAnim:false}));window.dispatchEvent(new Event('settings:changed'));});
 await p.getByLabel('Trạng thái điểm trừ',{exact:true}).selectOption('not_included');await save(12);assert.equal(await g.locator('.score-change').count(),0);
 const events=await p.evaluate(()=>window.__goalEvents);assert.ok(events.length>=6);for(const e of events)assert.ok(e.y>=50&&e.bottom<=e.height,`all targets begin onscreen ${JSON.stringify(e)}`);
 for(const theme of ['dark','light'])for(const width of [1440,768,390,320]){await p.setViewportSize({width,height:900});await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`no overflow ${theme}/${width}`);}
 assert.deepEqual(errors,[]);assert.equal(writes[0].current_total_score,57);
 console.log('PASS saved goal held during edits/failure, save then scroll then gain/loss, same DOM after refetch, base preserved, repeated save, included/no-base, reduced motion,320–1440/light+dark; synthetic APIs only');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
