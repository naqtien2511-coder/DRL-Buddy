const enterWorkspace=require('./enter_workspace.cjs');
// Mocked inventory only; no authentication, crawl, AI or data writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
   const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false})),theme);
   const items=Array.from({length:25},(_,i)=>({id:i+1,title:`Hoạt động kiểm thử ${i+1}`,organizer:'Trường',label:'POTENTIAL_DRL',status:'NONE'}));
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked mutation'}});}
    const json=path==='auth/me'?{user:{id:902,username:'fixture',display_name:'Harry Fixture'}}:path==='auth/config'?{google_ready:false}:path==='chat/config'?{ready:true,managed_by:'server',mode:'AI'}:path==='dashboard'?{profile:{},stats:{n_activities:25,n_posts:24},totals:{max_score:100},progress_rows:[]}:path==='activities'?{items,total:25}:path==='criteria'?{items:Array.from({length:24},(_,i)=>({code:`TC_${i}`,name:`Tiêu chí ${i}`,category:i%2?'Học tập':'Cộng đồng',max_score:5}))}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const css=sel=>p.locator(sel).first().evaluate(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,blur:s.backdropFilter,position:s.position,top:s.top,z:s.zIndex,border:s.borderTopColor,shadow:s.boxShadow};});
   const alpha=s=>s.bg.startsWith('rgba(')?Number(s.bg.split(',').at(-1).replace(')','')):1;
   const glass=async(sel,minimum=.74)=>{const s=await css(sel);assert.match(s.blur,/blur\(/,`${sel} blur`);assert.ok(alpha(s)<1&&alpha(s)>=minimum,`${sel}: ${JSON.stringify(s)}`);};
   const opaque=async sel=>{const s=await css(sel);assert.equal(s.blur,'none',`${sel} never blur`);assert.equal(alpha(s),1,`${sel} opaque`);};
   await glass('.buddy-chat-launcher');await opaque('.hero-forecast');
   await opaque('.mockup-kpi');
   await p.locator('.account-menu-trigger').click();await glass('.account-dropdown-menu',.6);await p.keyboard.press('Escape');
   await p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true}).click();await glass('.buddy-chat-panel');await opaque('.chat-privacy');
   await p.screenshot({path:`/home/user/pwtest/floating-glass-chat-${theme}.png`});
   await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
   const open=async id=>{
    await p.evaluate(()=>scrollTo(0,0));
    if((await p.viewportSize()).width<1024){await p.locator('[data-mobile-nav="more"]').click();await p.locator(`[data-mobile-menu="${id}"]`).click();}
    else await p.getByRole('button',{name:id==='warehouse'?'Kho hoạt động':'Quy chế ĐRL',exact:true}).click();
    await p.locator(`[data-page="${id}"]`).waitFor();
   };
   for(const width of [1440,390,320]){
    await p.setViewportSize({width,height:900});
    for(const id of ['warehouse','criteria']){
     await open(id);
     const selector=id==='warehouse'?'.warehouse-filters':'.criteria-search-panel';
     await glass(selector,.74);const s=await css(selector);assert.equal(s.position,'sticky');assert.equal(s.z,'20');
     await opaque(id==='warehouse'?'.activity-entry':'.criteria-item');
     await p.locator(selector).evaluate(e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY+120));
     await p.waitForTimeout(80);
     const box=await p.locator(selector).boundingBox();assert.ok(Math.abs(box.y-(width>=1024?16:8))<2,`${id} actually sticky: ${JSON.stringify(box)}`);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no page overflow');
     if(width===1440&&id==='warehouse'){
      await glass('.warehouse-pagination');
      await p.locator('.warehouse-pagination[data-position="bottom"]').getByRole('button',{name:'Trang sau'}).click();
      await p.waitForTimeout(100);
      const heading=await p.locator('.warehouse-results-heading').boundingBox(),tools=await p.locator(selector).boundingBox();
      assert.ok(heading.y>=tools.y+tools.height,'page results stay below sticky tools');
     }
     if(width===390&&id==='warehouse'){
      const previous=Number((await p.locator(selector).evaluate(e=>getComputedStyle(e.parentElement).getPropertyValue('--sticky-tools-clearance'))).replace('px',''));
      await p.locator('.mobile-filter-toggle').click();await p.waitForTimeout(80);
      const expanded=Number((await p.locator(selector).evaluate(e=>getComputedStyle(e.parentElement).getPropertyValue('--sticky-tools-clearance'))).replace('px',''));
      assert.ok(expanded>previous,'scroll clearance tracks expanded tools');await p.locator('.mobile-filter-toggle').click();
     }
     await p.screenshot({path:`/home/user/pwtest/floating-glass-${id}-${theme}-${width}.png`});
    }
   }
   await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,0));
   await p.getByRole('button',{name:'Mở hướng dẫn bắt đầu',exact:true}).click();await glass('.tutorial-caption');await p.keyboard.press('Escape');
   // Accessibility preference must replace translucent surfaces, not just blur.
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});
   assert.ok(await p.evaluate(()=>matchMedia('(prefers-reduced-transparency:reduce)').matches));
   await opaque('.buddy-chat-launcher');await opaque('.criteria-search-panel');
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await p.close();
  }
  console.log('PASS selective glass+opaque reading/stat cards,light/dark,actual sticky 1440/390/320,pagination scroll clearance,expanded-filter observer,reduced-transparency fallback,no writes/errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
