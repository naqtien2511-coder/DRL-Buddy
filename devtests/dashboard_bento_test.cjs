const enterWorkspace=require('./enter_workspace.cjs');
// Read-only visual trial. All provider/auth/crawler/mutation calls blocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1100},timezoneId:'Asia/Ho_Chi_Minh',reducedMotion:'reduce'});const errors=[],writes=[];let missing=false;
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.setFixedTime(new Date('2026-11-30T20:00:00+07:00'));
   await p.addInitScript(theme=>{localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');},theme);
   const rows=['Chấp hành nội quy','Tinh thần học tập','Hoạt động & phong trào','Trách nhiệm cộng đồng','Cán bộ lớp & khen thưởng'].map((name,i)=>({criterion_code:`TC_${i+1}`,name,max_score:20,pred_min:0,pred_max:0,n_activities:0}));
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}
    const json=path==='auth/me'?{user:{id:902,display_name:'Harry Cooper',username:'fixture'}}:path==='auth/config'?{google_ready:false}:path==='dashboard'?{stats:{n_activities:5,n_posts:24,n_completed:0,n_verified:0,n_criteria:5,n_schedule:50},profile:missing?{}:{current_total_score:0,target_score:90},completed:missing?undefined:[],totals:{min:0,max:0,max_score:100,n_activities:0},progress_rows:rows}:path==='schedule'?missing?{}:{items:[{day_of_week:'Monday'},{day_of_week:'Friday'},{event_date:'2026-12-07'},{day_of_week:'Monday',event_type:'personal'}]}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:path==='criteria'?{items:rows}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   for(const width of [1568,1440,1280,1024,768,640,390,320]){
    await p.setViewportSize({width,height:1100});await p.evaluate(()=>scrollTo(0,0));
    const score=await p.locator('.forecast-summary-card').boundingBox(),stats=await p.locator('.dashboard-summary').boundingBox();
    assert.equal(await p.locator('.mockup-kpi').count(),4);
    assert.deepEqual(await p.locator('.kpi-label').allInnerTexts(),['Hoạt động trong kho','Đã tham gia','Đã xác minh','Tiết TKB tuần này']);
    assert.equal(await p.locator('[data-stat="n_schedule"] .summary-value').innerText(),'2 buổi','weekly classes not total50 nor invented school periods');
    if(width>=768){assert.ok(score.x+score.width<=stats.x);assert.ok(Math.abs(stats.width/score.width-2)<.05,`one-third/two-thirds ${width}: ${JSON.stringify({score,stats})}`);}
    else assert.ok(score.y+score.height<=stats.y);
    assert.ok(await p.locator('.weekly-pulse').innerText().then(x=>x.includes('0/90đ')));
    assert.match(await p.locator('.weekly-pulse-streak').innerText(),/0 ngày/);
    const note=await p.locator('[data-stat="n_completed"] .kpi-note').evaluate(e=>getComputedStyle(e).color);
    assert.equal(note,theme==='light'?'rgb(71, 85, 105)':'rgb(203, 213, 225)');
    assert.equal(await p.locator('.hero-greeting').evaluate(e=>getComputedStyle(e).fontSize),width>=768?'32px':'30px');
    assert.equal(await p.locator('.hero-message').evaluate(e=>getComputedStyle(e).fontSize),'15px');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no overflow');
    for(const s of await p.locator('.kpi-label').evaluateAll(els=>els.map(e=>({size:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,clipped:e.scrollWidth>e.clientWidth+1}))))assert.deepEqual(s,{size:'14px',weight:'700',clipped:false});
    assert.equal(await p.locator('.forecast-group').count(),5);
    if([1568,390].includes(width)){
     await p.screenshot({path:`/home/user/pwtest/dashboard-bento-${theme}-${width}.png`});
     await p.locator('.forecast').scrollIntoViewIfNeeded();await p.screenshot({path:`/home/user/pwtest/dashboard-bento-criteria-${theme}-${width}.png`});
    }
   }
   await p.setViewportSize({width:1440,height:1100});
   await p.getByRole('button',{name:'Xem thêm: Chấp hành nội quy',exact:true}).click();assert.equal(await p.locator('.forecast-group').first().locator('details').getAttribute('open'),'');
   await p.getByRole('button',{name:'Thu gọn: Chấp hành nội quy',exact:true}).click();assert.equal(await p.locator('.forecast-group').first().locator('details').getAttribute('open'),null);
   await p.getByRole('button',{name:'Tìm hoạt động cho Chấp hành nội quy',exact:true}).click();await p.locator('[data-page="warehouse"]').waitFor();
   assert.equal(await p.getByLabel('Lọc theo tiêu chí',{exact:true}).inputValue(),'TC_1');
   await p.getByRole('button',{name:'Tổng quan',exact:true}).click();await p.locator('.weekly-pulse').waitFor();
   await p.getByRole('button',{name:'Lộ trình tối ưu',exact:true}).filter({has:p.locator('svg')}).last().click();await p.locator('[data-page="pathway"]').waitFor();
   await p.getByRole('button',{name:'Tổng quan',exact:true}).click();await p.locator('.weekly-pulse').waitFor();
   missing=true;await p.evaluate(()=>dispatchEvent(new Event('activities:changed')));await p.waitForTimeout(100);
   assert.match(await p.locator('.weekly-pulse-streak').innerText(),/Chưa đủ dữ liệu/);assert.match(await p.locator('.weekly-pulse-goal').innerText(),/Chưa đặt/);assert.equal(await p.locator('[data-stat="n_schedule"] .summary-value').innerText(),'—');
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS bento1:2+4metrics,real weekly classes/streak/profile target+honest missing,caption contrast,32px-desktop/30px-mobile+15px hero,5 criterion cards+disclosure+filtered-explore/pathway,light/dark320–1568,no overflow/writes/errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
