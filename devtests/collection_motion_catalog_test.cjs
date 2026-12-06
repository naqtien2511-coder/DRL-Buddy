const enterWorkspace=require('./enter_workspace.cjs');
// Fixtures only: no real crawl, authentication or database mutations.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [theme,motion,reduced] of [['light',true,false],['dark',true,false],['light',false,false],['dark',true,true]]){
   const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:reduced?'reduce':'no-preference'});
   let completed=0;const errors=[],writes=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({theme,motion})=>localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:motion})),{theme,motion});
   const stats=()=>({n_posts:completed===6?14:0,n_activities:completed===6?1:0});
   const job=()=>({id:'motion',state:completed===6?'done':'running',completed,total:6,n_records:22,inventory:stats(),result:{saved:{n_posts:completed===6?14:0,n_activities:completed===6?1:0}},sources:[{key:'s1',name:'HCMUS fixture',state:completed>=5?'error':'fetching',scanned:0,kept:0,collected:0,message:'ReadTimeout: fixture only'}]});
   const supported=Array.from({length:6},(_,i)=>({key:`s${i}`,name:`Nguồn ${i}`,url:`https://school.test/source-${i}`}));
   await page.route('**/api/v1/**',route=>{
    const path=new URL(route.request().url()).pathname.split('/api/v1/')[1];
    if(route.request().method()!=='GET'){
     writes.push(path);
     return path==='crawler/bootstrap'?route.fulfill({json:{state:'running',job:job()}}):route.fulfill({status:403,json:{detail:'Blocked write'}});
    }
    const data=path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='dashboard'?{stats:stats(),profile:{},totals:{},progress_rows:[]}:path==='activities'?{items:completed===6?[{id:1,title:'Fixture activity'}]:[],total:completed===6?1:0}:path==='crawler/jobs/motion'?job():path==='crawler/sources'?{supported_sources:supported,sources:[0,2,4].map(i=>({id:i+1,source_type:`s${i}`,name:`Nguồn ${i}`,url:'',connection_status:'AUTO_CRAWL'})),duplicates:0,stats:stats()}:{};
    return route.fulfill({json:data});
   });
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(page);
   const notice=page.locator('.collection-notice'),swimmer=page.locator('.collection-swimmer');
   await swimmer.waitFor();assert.equal(await swimmer.evaluate(e=>e.style.left),'0%');
   completed=3;
   await page.waitForFunction(()=>document.querySelector('.collection-swimmer')?.style.left==='50%');
   const active=motion&&!reduced;
   assert.equal(await page.locator('.collection-whale').evaluate(e=>getComputedStyle(e).animationName),active?'collection-swim':'none');
   completed=6;await page.locator('.collection-notice.is-ready').waitFor();
   assert.equal(await notice.locator('progress,.collection-swimmer').count(),0,'no 100% progress/whale in completed notice');
   assert.equal(await notice.locator('.collection-ready-icon svg').count(),1);
   await page.screenshot({path:`/home/user/pwtest/collection-motion-${theme}-${active?'on':'off'}.png`});
   await notice.getByRole('button',{name:'Đóng thông báo thu thập',exact:true}).click();
   if(active){
    const state=await notice.evaluate(e=>({animations:e.getAnimations().length,slotAnimations:e.parentElement.getAnimations().length,overflow:getComputedStyle(e.parentElement).overflow,minHeight:getComputedStyle(e.parentElement).minHeight}));
    assert.equal(state.animations,1);assert.equal(state.slotAnimations,1);assert.equal(state.overflow,'clip');assert.equal(state.minHeight,'0px');
   }
   await notice.waitFor({state:'detached'});
   completed=5;await page.evaluate(()=>sessionStorage.setItem('drl_crawl_job','motion'));
   await page.getByRole('button',{name:'Thu thập tự động',exact:true}).first().click();
   await page.locator('.crawler-source').first().waitFor();
   assert.equal(await page.locator('.crawler-source').count(),6);
   for(let i=0;i<6;i++)assert.match(await page.locator('.crawler-source').nth(i).innerText(),new RegExp(`https://school.test/source-${i}`));
   assert.match(await page.locator('.crawler-source').nth(1).innerText(),/Nguồn mặc định/);
   assert.match(await page.locator('.crawler-source').nth(0).innerText(),/Đã ghi nhận trong kho/);
   assert.match(await page.locator('.crawl-stage-summary').innerText(),/Chưa xác định có bài mới/);
   assert.doesNotMatch(await page.locator('.crawl-stage-summary').innerText(),/Chưa có bài mới để lọc/);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,['crawler/bootstrap']);await page.close();
  }
  console.log('PASS whale follows progress,compact success without completed progress,animated close,motion/reduced-motion settings,6 catalog vs3 saved,URL fallback,error≠no new posts,light/dark,no real writes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
