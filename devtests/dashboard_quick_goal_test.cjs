const enterWorkspace=require('./enter_workspace.cjs');
// Explicit saves intercepted; no real profile/data/auth writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1100},reducedMotion:'reduce'});const errors=[],writes=[];
   let profile={student_id:'fixture-student',semester:'fixture-semester',full_name:'Fixture Only',faculty:'Fixture Faculty',current_total_score:43,target_score:0,score_type:'OFFICIAL',has_detailed_criteria:true},fail=false,hold=false,held;
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){
     const body=r.request().postDataJSON();writes.push({path,method:r.request().method(),body});
     if(path==='profile/target'&&r.request().method()==='PATCH'){
      assert.deepEqual(Object.keys(body).sort(),['semester','student_id','target_score']);
      if(fail)return r.fulfill({status:503,json:{detail:'Fixture save unavailable'}});
      const complete=()=>{profile={...profile,target_score:body.target_score};return r.fulfill({json:{profile}});};
      if(hold){held=complete;return;}return complete();
     }
     return r.fulfill({status:403,json:{detail:'Blocked unexpected mutation'}});
    }
    const json=path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:1}:path==='schedule'?{items:[]}:path==='dashboard'?{profile,completed:[],stats:{n_activities:1},totals:{min:3,max:5,max_score:100,n_activities:0},progress_rows:[{criterion_code:'TC_1',name:'Fixture criterion',max_score:20,pred_min:0,pred_max:0,n_activities:0}]}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const trigger=p.getByRole('button',{name:'Chỉnh mục tiêu kỳ này',exact:true}),input=p.getByRole('spinbutton',{name:'Điểm mục tiêu kỳ này'}),save=p.getByRole('button',{name:'Lưu',exact:true});
   assert.match(await trigger.innerText(),/Chưa đặt/);assert.equal(writes.length,0);
   for(const width of [1568,1440,1024,768,390,320]){
    await p.setViewportSize({width,height:1100});
    const dividers=await p.locator('.weekly-pulse-divider:visible').all();assert.equal(dividers.length,width>=1200?2:1);
    for(const divider of dividers){const style=await divider.evaluate(e=>{const s=getComputedStyle(e);return {w:s.width,h:s.height,c:s.backgroundColor};});assert.deepEqual(style,{w:'1px',h:'16px',c:theme==='dark'?'rgb(51, 65, 85)':'rgb(226, 232, 240)'});}
    await trigger.click();assert.equal(await input.evaluate(e=>e===document.activeElement),true);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'editor fits mobile');
    assert.ok(await input.evaluate(e=>e.getBoundingClientRect().right<=innerWidth),'input not clipped');
    if([1568,390].includes(width))await p.screenshot({path:`/home/user/pwtest/dashboard-quick-goal-${theme}-${width}.png`});
    await input.fill('80');await p.keyboard.press('Escape');assert.equal(writes.length,0);assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
   }
   await p.setViewportSize({width:390,height:1100});await trigger.click();
   for(const value of ['', '0','101','-1']){await input.fill(value);await save.click();assert.equal(writes.length,0);assert.match(await p.getByRole('alert').innerText(),/lớn hơn 0/);}
   await input.fill('90');await input.press('Enter');await trigger.waitFor();assert.match(await trigger.innerText(),/43\/90đ/);assert.equal(writes.length,1);assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
   await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);assert.match(await trigger.innerText(),/43\/90đ/,'server goal survives reload');
   fail=true;await trigger.click();await input.fill('80');await save.click();await p.getByRole('alert').waitFor();assert.match(await p.getByRole('alert').innerText(),/Fixture save unavailable/);assert.equal(profile.target_score,90);assert.equal(await input.inputValue(),'80');
   fail=false;hold=true;await save.click();await p.waitForTimeout(60);const count=writes.length;assert.equal(count,3);assert.equal(await input.isDisabled(),true);assert.equal(await p.getByRole('button',{name:'Đang lưu…',exact:true}).isDisabled(),true);
   await input.press('Enter');assert.equal(writes.length,count,'single flight');await held();await trigger.waitFor();assert.match(await trigger.innerText(),/43\/80đ/);
   assert.equal(profile.current_total_score,43);assert.equal(profile.score_type,'OFFICIAL');assert.equal(await p.getByRole('meter',{name:'Tiến trình điểm dự kiến',exact:true}).getAttribute('aria-valuenow'),'5','forecast unaffected');
   // Missing profile is explicit: never invent an identity/semester or fake a save.
   profile={};await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.waitForTimeout(100);await trigger.click();await input.fill('90');await save.click();assert.equal(writes.length,count);assert.match(await p.getByRole('alert').innerText(),/MSSV và học kỳ/);assert.ok(await p.getByRole('button',{name:'Mở hồ sơ',exact:true}).isVisible());
   assert.deepEqual(errors,[]);assert.ok(writes.every(w=>w.path==='profile/target'));await p.close();
  }
  console.log('PASS inline goal blank/existing/edit/cancel/Escape/focus,validation,explicit target-only save,persistence,error+retry,single-flight,missing-profile honest fallback,unchanged scores,thin theme dividers,320–1568 light/dark,no real writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
