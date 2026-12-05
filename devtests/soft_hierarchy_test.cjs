const enterWorkspace=require('./enter_workspace.cjs');
// Visual hierarchy only. Every API and provider write is mocked/blocked.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
function luminance(rgb){const values=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return values[0]*.2126+values[1]*.7152+values[2]*.0722;}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const errors=[],writes=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false})),theme);
   await p.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.route('**/api/v1/**',r=>{
    const endpoint=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){
     writes.push(endpoint);
     if(endpoint==='chat')return r.fulfill({json:{reply:'Điểm chỉ là **dự kiến**.\n\nBạn cần đối chiếu bài gốc và quy chế.',mode:'AI',sources:[]}});
     return r.fulfill({status:403,json:{detail:'Blocked write'}});
    }
    const value=endpoint==='auth/me'?{user:{id:902,username:'fixture',display_name:'Harry Cooper (Quang Tiến)',email:'fixture@example.test'}}:endpoint==='auth/config'?{google_ready:false}:endpoint==='chat/config'?{ready:true,mode:'AI',managed_by:'server'}:endpoint==='dashboard'?{profile:{},stats:{n_activities:5,n_completed:0,n_verified:0,n_posts:24,n_criteria:5,n_schedule:0},totals:{max_score:100},progress_rows:[]}:endpoint==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:{};
    return r.fulfill({json:value});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);await p.locator('.kpi-label').first().waitFor();await p.evaluate(()=>document.fonts.ready);
   const css=selector=>p.locator(selector).first().evaluate(e=>{const s=getComputedStyle(e);return {text:e.innerText,size:s.fontSize,weight:s.fontWeight,line:s.lineHeight,transform:s.textTransform,spacing:s.letterSpacing,color:s.color,background:s.backgroundColor,border:s.borderTopColor};});
   assert.deepEqual(await p.locator('.kpi-label').allInnerTexts(),['Hoạt động trong kho','Đã tham gia','Đã xác minh','Tiết TKB tuần này']);
   for(const s of await p.locator('.kpi-label').evaluateAll(items=>items.map(e=>{const s=getComputedStyle(e);return {size:s.fontSize,weight:s.fontWeight,transform:s.textTransform,spacing:s.letterSpacing,line:s.lineHeight};}))){assert.deepEqual(s,{size:'14px',weight:'700',transform:'none',spacing:'normal',line:'21px'});}
   assert.equal((await css('.hero-forecast-label')).text,'Điểm dự kiến');assert.equal((await css('.hero-forecast-label')).size,'16px');assert.equal((await css('.hero-forecast-label')).weight,'700');
   assert.equal((await css('.dashboard-stat-heading h2')).text,'Tổng quan học kỳ');assert.equal((await css('#forecast-title')).text,'Phân bổ điểm theo tiêu chí');
   const desc=theme==='light'?'rgb(71, 85, 105)':'rgb(203, 213, 225)',caption=theme==='light'?'rgb(100, 116, 139)':'rgb(148, 163, 184)';
   assert.equal((await css('.hero-message')).color,desc);assert.equal((await css('.kpi-note')).color,desc);assert.equal((await css('.kpi-note')).line,'18.75px');
   const before=await p.locator('.dashboard-hero').boundingBox();await p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true}).click();
   const after=await p.locator('.dashboard-hero').boundingBox();assert.deepEqual(after,before,'floating chat does not reflow dashboard');
   const privacy=await css('.chat-privacy p'),scope=await css('.chat-scope-list small');
   for(const value of [privacy,scope]){assert.equal(value.size,'13.5px');assert.equal(value.color,desc);assert.equal(value.line,'21.6px');}
   assert.equal((await css('.chat-eyebrow')).text,'Một chút tò mò, nhiều khám phá');
   const panelShadow=await p.locator('.buddy-chat-panel').evaluate(e=>getComputedStyle(e).boxShadow);assert.ok((panelShadow.match(/rgba?\(/g)||[]).length>=2,panelShadow);
   const back=theme==='light'?'rgb(255, 255, 255)':'rgb(16, 30, 48)';
   for(const selector of ['.chat-scope-list > button','.chat-privacy']){
    const s=await css(selector);assert.equal(s.background,back);assert.ok(contrast(desc,s.background)>=4.5,'description contrast');
    if(theme==='light')assert.equal(s.border,'rgb(226, 232, 240)');
   }
   if(theme==='light'){
    await p.locator('.chat-scope-list > button').first().hover();assert.equal((await css('.chat-scope-list > button')).background,'rgb(255, 255, 255)');
   }
   await p.screenshot({path:`/home/user/pwtest/soft-hierarchy-start-${theme}.png`});
   for(const width of [320,390,768,1440]){
    await p.setViewportSize({width,height:568});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    const panel=await p.locator('.buddy-chat-panel').boundingBox(),start=await p.locator('.chat-start').boundingBox();
    assert.ok(panel.x>=0&&panel.y>=0&&panel.x+panel.width<=width&&panel.y+panel.height<=568);
    assert.ok(start.height>0&&start.y+start.height<=panel.y+panel.height+1);
    await p.locator('.chat-privacy').scrollIntoViewIfNeeded();assert.ok(await p.locator('.chat-privacy').isVisible());
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await p.setViewportSize({width:1440,height:1000});await p.locator('.chat-scope-list button').first().click();
   const input=p.getByRole('textbox',{name:'Nhắn cho Sóng'});await input.fill('Điểm dự kiến là gì?');await input.press('Enter');await p.locator('.is-assistant .chat-bubble').waitFor();
   const bubble=await css('.is-assistant .chat-bubble');assert.equal(bubble.size,'14px');assert.equal(bubble.line,'22.4px');
   assert.equal(await p.locator('.is-assistant .chat-bubble p + p').evaluate(e=>getComputedStyle(e).marginTop),'10px');
   const help=await css('.chat-composer > p');assert.equal(help.size,'12.5px');assert.equal(help.color,caption);assert.ok(contrast(help.color,(await css('.chat-composer')).background)>=4.5);
   for(const width of [320,390,1440]){
    await p.setViewportSize({width,height:568});const panel=await p.locator('.buddy-chat-panel').boundingBox(),composer=await p.locator('.chat-composer').boundingBox();assert.ok(composer.y+composer.height<=panel.y+panel.height+1);
   }
   await p.setViewportSize({width:1440,height:1000});await p.screenshot({path:`/home/user/pwtest/soft-hierarchy-chat-${theme}.png`});
   assert.deepEqual(errors,[]);assert.deepEqual(writes,['chat']);await p.close();
  }
  console.log('PASS sentence-case labels/14px700, one dashboard eyebrow, slate description+caption roles, >=4.5 contrast,14px bubbles+10px paragraphs,13.5px privacy,white bordered light cards/dark surfaces,glass inset+drop shadow,no reflow,320px scroll+composer,no real writes/AI');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
