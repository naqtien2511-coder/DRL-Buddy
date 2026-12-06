const enterWorkspace=require('./enter_workspace.cjs');
// All API calls mocked. Font files are same-origin; no real auth/AI/data writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const screenshots=process.env.SCREENSHOT_DIR||'/home/user/pwtest';
(async()=>{
 const browser=await chromium.launch();
 try {
  for(const theme of ['dark','light']){
   const page=await browser.newPage({viewport:{width:1440,height:1050},reducedMotion:'reduce'});
   let user=null,logoutFails=false;const chats=[],writes=[],fontRequests=[],errors=[];
   const fixture={id:989,username:'fixture',display_name:'Nguyễn Hoàng Minh Anh — Sinh viên kiểm thử',email:'sinhvien.kiemthu.diachi.rat.dai@example.test',google_email:'sinhvien.kiemthu.diachi.rat.dai@example.test',google_linked:true,has_password:false,avatar_color:'#0f766e',google_picture:'https://avatar.example.test/broken.png'};
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(r.resourceType()==='font')fontRequests.push(r.url());});
   await page.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false})),theme);
   await page.route('https://avatar.example.test/**',r=>r.fulfill({status:404,body:''}));
   await page.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await page.route('**/api/v1/**',async r=>{
    const endpoint=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){
     if(['chat','auth/logout'].includes(endpoint))writes.push(endpoint);
     if(endpoint==='chat'){
      chats.push(r.request().postDataJSON());
      return r.fulfill({json:{reply:'Điểm **dự kiến** không phải điểm chính thức.\n\nBạn cần đối chiếu bài gốc và quy chế.\nGiữ nguyên dòng đơn ở đây.\n\n<script>Không chạy mã</script>',sources:[],mode:'AI'}});
     }
     if(endpoint==='auth/logout'){
      if(logoutFails)return r.fulfill({status:503,json:{detail:'Chưa đăng xuất được. Hãy thử lại.'}});
      user=null;return r.fulfill({json:{ok:true}});
     }
     return r.fulfill({status:403,json:{detail:'Blocked unrelated write'}});
    }
    const data=endpoint==='auth/me'?{user}:endpoint==='auth/config'?{google_ready:false}:endpoint==='chat/config'?{ready:true,mode:'AI',managed_by:'server'}:endpoint==='dashboard'?{profile:{full_name:'Minh Anh'},stats:{n_activities:24,n_completed:5,n_verified:0,n_posts:24,n_criteria:5,n_schedule:0},progress_rows:[],totals:{}}:endpoint==='activities'?{items:[{id:1,title:'Hoạt động kiểm thử',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW'}],total:24}:{};
    return r.fulfill({json:data});
   });
   await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(page);
   await page.locator('.summary-value').first().waitFor();
   for(const weight of [400,500,600,700]){
    assert.ok(await page.evaluate(async weight=>{const faces=await document.fonts.load(`${weight} 16px "Plus Jakarta Sans"`,'ĐRL Buddy: Nguyễn Hoàng, ắ ằ ẵ ặ ế ề ễ ệ ố ồ ỗ ộ ớ ờ ỡ ợ ứ ừ ữ ự');return faces.length>0&&faces.every(f=>f.status==='loaded');},weight));
   }
   const style=selector=>page.locator(selector).first().evaluate(el=>{const s=getComputedStyle(el);return {family:s.fontFamily,weight:s.fontWeight,size:s.fontSize,line:s.lineHeight,spacing:s.letterSpacing,color:s.color,numbers:s.fontVariantNumeric};});
   assert.match((await style('body')).family,/^"Plus Jakarta Sans"/);
   for(const selector of ['.account-chip','.theme-toggle','.nav-label'])assert.match((await style(selector)).family,/Plus Jakarta Sans/);
   assert.equal((await style('.nav-label')).weight,'500');assert.equal((await style('.nav-label')).size,'15px');assert.equal((await style('.nav-label')).line,'21px');
   for(const width of [1440,1280,1024]){await page.setViewportSize({width,height:1050});for(const label of await page.locator('.sidebar-shell .nav-label').all())assert.ok(await label.evaluate(e=>e.getBoundingClientRect().height<=22&&e.scrollWidth<=e.clientWidth),'larger sidebar labels stay on one unclipped line');}
   await page.setViewportSize({width:1440,height:1050});
   assert.equal((await style('.kpi-label')).weight,'700');assert.equal((await style('.kpi-label')).size,'14px');
   assert.equal((await style('.summary-value')).weight,'700');assert.match((await style('.summary-value')).numbers,/tabular-nums/);
   const title=await style('.hero-greeting');assert.equal(title.weight,'700');assert.ok(title.spacing==='normal'||parseFloat(title.spacing)===0,'dashboard greeting uses relaxed zero tracking');
   const note=await style('.kpi-note');assert.equal(note.size,theme==='dark'?'13px':'12.5px');assert.equal(note.line,theme==='dark'?'20.8px':'18.75px');if(theme==='dark')assert.equal(note.color,'rgb(203, 213, 225)');
   // Prove the accented Vietnamese glyphs use an actual custom Jakarta font,
   // not just a CSS font-family declaration falling back to a system font.
   const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
   const {root}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.hero-greeting'});
   const platform=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
   assert.ok(platform.fonts.some(f=>f.isCustomFont&&/Plus Jakarta Sans/.test(f.familyName)),JSON.stringify(platform));
   assert.ok(!fontRequests.some(url=>/be-vietnam|fonts\.googleapis|fonts\.gstatic/.test(url)),JSON.stringify(fontRequests));
   assert.ok(fontRequests.some(url=>/plus-jakarta-sans-vietnamese/.test(url)));
   assert.equal(await page.locator('.account-menu-trigger').count(),0,'guest has navigation, not a fake dropdown');
   for(const width of [1440,1024,768,390,320]){
    await page.setViewportSize({width,height:900});
    const dock=await page.locator('.account-toolbar').boundingBox(),chip=await page.locator('.account-chip').boundingBox(),toggle=await page.locator('.theme-toggle').boundingBox();
    assert.ok(dock.x>=0&&dock.x+dock.width<=width&&dock.y>=0);
    assert.ok(Math.abs(chip.height-toggle.height)<1,'theme control and chip aligned');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await page.setViewportSize({width:1440,height:1050});
   await page.screenshot({path:path.join(screenshots,`jakarta-dashboard-${theme}.png`)});
   await page.locator('.account-chip').click();if(await page.locator('[data-page="login"]').count())await page.locator('.login-guest').click();await page.locator('.profile-fields').waitFor();
   assert.match((await style('input:not([type="file"])')).family,/Plus Jakarta Sans/);
   // Signed-in identity and independent menu keyboard navigation.
   user=fixture;await page.reload({waitUntil:'networkidle'});await enterWorkspace(page);await page.locator('.account-menu-trigger').waitFor();
   await page.waitForFunction(()=>document.querySelector('.account-chip-avatar')?.textContent==='N');
   assert.equal(await page.locator('.account-chip-avatar img').count(),0,'broken photo falls back to initial');
   const trigger=page.getByRole('button',{name:'Mở menu tài khoản',exact:true});
   await trigger.focus();await page.keyboard.press('ArrowDown');
   await page.getByRole('menu').waitFor();
   assert.equal(await page.getByRole('menuitem',{name:'Tài khoản của bạn',exact:true}).evaluate(e=>document.activeElement===e),true);
   await page.keyboard.press('End');assert.match(await page.evaluate(()=>document.activeElement.textContent),/Đăng xuất/);
   await page.keyboard.press('Home');assert.match(await page.evaluate(()=>document.activeElement.textContent),/Tài khoản của bạn/);
   for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:568});
    const menu=await page.getByRole('menu').boundingBox();assert.ok(menu.x>=0&&menu.x+menu.width<=width+1&&menu.y+menu.height<=568,JSON.stringify({width,menu}));
    const triggerBox=await trigger.boundingBox();assert.ok(triggerBox.width>=44&&triggerBox.height>=44);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===390)await page.screenshot({path:path.join(screenshots,`jakarta-account-mobile-${theme}.png`)});
   }
   await page.setViewportSize({width:1440,height:1050});await page.screenshot({path:path.join(screenshots,`jakarta-account-${theme}.png`)});
   await page.keyboard.press('Escape');assert.equal(await page.getByRole('menu').count(),0);assert.ok(await trigger.evaluate(e=>document.activeElement===e));
   await trigger.click();await page.locator('.hero-greeting').click();assert.equal(await page.getByRole('menu').count(),0,'outside click closes menu');
   await trigger.click();await page.getByRole('menuitem',{name:'Tài khoản của bạn',exact:true}).click();await page.locator('.account-access-card.is-signed-in').waitFor();
   logoutFails=true;await trigger.click();await page.getByRole('menuitem',{name:'Đăng xuất',exact:true}).click();await page.waitForTimeout(100);assert.ok(await trigger.isVisible(),'failed logout keeps identity');
   logoutFails=false;if(!(await page.getByRole('menu').count()))await trigger.click();await page.getByRole('menuitem',{name:'Đăng xuất',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.account-menu-trigger'));
   await page.locator('[data-page="landing"]').waitFor();await enterWorkspace(page);
   // Chat paragraphs / exact type scale / safe text in both themes.
   await page.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true}).click();await page.locator('.chat-scope-list button').first().click();
   const input=page.getByRole('textbox',{name:'Nhắn cho Sóng'});await input.fill('Điểm dự kiến có phải điểm chính thức không?');await input.press('Enter');await page.locator('.chat-message.is-assistant').waitFor();
   const paragraphs=page.locator('.is-assistant .chat-bubble > p');assert.equal(await paragraphs.count(),3);
   assert.equal(await paragraphs.nth(1).evaluate(e=>getComputedStyle(e).marginTop),'10px');
   assert.match(await paragraphs.nth(1).innerText(),/quy chế\.\nGiữ nguyên/);
   assert.equal(await page.locator('.chat-bubble script').count(),0);assert.match(await page.locator('.chat-bubble').last().innerText(),/<script>/);
   assert.match((await style('.chat-input-wrap textarea')).family,/Plus Jakarta Sans/);
   for(const who of ['user','assistant']){
    const s=await style(`.is-${who} .chat-bubble`);assert.equal(s.size,'14px');assert.equal(s.weight,'400');assert.ok(Math.abs(parseFloat(s.line)-22.4)<.01);if(theme==='dark')assert.equal(s.color,'rgb(241, 245, 249)');
   }
   for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:568});const panel=await page.locator('.buddy-chat-panel').boundingBox(),composer=await page.locator('.chat-composer').boundingBox();
    assert.ok(panel.y>=0&&composer.y+composer.height<=panel.y+panel.height+1,'chat composer remains in bounds');
   }
   await page.setViewportSize({width:1440,height:1050});await page.screenshot({path:path.join(screenshots,`jakarta-chat-${theme}.png`)});
   assert.equal(chats.length,1);assert.deepEqual(Object.keys(chats[0]).sort(),['messages','scope']);
   assert.ok(writes.every(x=>['chat','auth/logout'].includes(x)),JSON.stringify(writes));assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('PASS Jakarta real custom Vietnamese glyphs/400–700/local fonts, exact type scale+tabular figures, 10px safe chat paragraphs+dark contrast, guest/signed account dock/mobile/keyboard/fallback photo/profile/logout success+failure, no real AI/auth/writes');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
