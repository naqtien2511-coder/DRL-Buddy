const enterWorkspace=require('./enter_workspace.cjs');
// All APIs/providers are fixtures. No real keys, AI charges or data mutations.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   let chats=[],held=null,fail=false,ready=false;const writes=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme,ai:{provider:'GEMINI',api_key:'retired-browser-secret',model:'retired-model'}})),theme);
   const names=['Thông báo Seminar Xác suất – Thống kê: Logistic Regression Model For Differentially-Private Matrix Masking Data','Đăng ký tham quan công ty DXC VIETNAM','Chương trình tập huấn sinh viên về kỹ năng Toán học'];
   const items=names.map((title,i)=>({id:i+1,title,organizer:'Khoa Toán - Tin học, HCMUS',location:'Phòng F208',start_time:'2026-12-05 14:00',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',score_range:'3–5đ',criterion_code:'TC_3',preview:'In the age of data-driven innovation, privacy-protected data collection methods have become essential for balancing the interests of organizations and individuals.',url:'https://school.test/article',registration_url:'https://forms.gle/fixture',done:false}));
   const overview={intro:'',highlights:['In the age of data-driven innovation, privacy-protected data collection methods have become essential for balancing the interests of organizations and individuals.'],audience:[],notes:['Thời hạn đăng ký: 01/12 – 05/12/2026'],registration:['Tham dự tự do nhưng cần đăng ký trước để Ban Tổ chức chuẩn bị phòng seminar phù hợp.'],source_text:'ORIGINAL FULL CONTENT\nTóm tắt báo cáo\nIn the age of data-driven innovation\nTHỜI HẠN ĐĂNG KÝ\n01/12 – 05/12/2026',has_content:true};
   await p.route('**/api/v1/**',async r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){
     writes.push(path);
     if(path==='chat'){
      chats.push(r.request().postDataJSON());
      if(fail)return r.fulfill({status:504,json:{detail:'AI phản hồi quá lâu. Câu hỏi vẫn được giữ.'}});
      return new Promise(resolve=>{held=async()=>{await r.fulfill({json:{reply:'Mở **Kho hoạt động** để tìm seminar. Điểm cần được xác minh [1].\n<img src=x onerror=alert(1)>',mode:'AI',sources:[{number:1,title:'Seminar gốc',url:'https://school.test/article'},{number:2,title:'Invalid URL fixture',url:'javascript:alert(1)'}]}});resolve();};});
     }
     return r.fulfill({status:403,json:{detail:'Blocked real write'}});
    }
    const data=path==='chat/config'?{ready,mode:'AI',managed_by:'server'}:path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='activities'?{items,total:3}:path.match(/^activities\/\d+$/)?{id:1,overview}:path==='dashboard'?{profile:{},stats:{n_activities:3,n_posts:3},totals:{},progress_rows:[]}:{};
    return r.fulfill({json:data});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const launch=p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true});
   assert.equal(await p.locator('.buddy-chat-panel').count(),0);
   await p.getByRole('button',{name:'Kho hoạt động',exact:true}).first().click();await p.locator('.activity-entry').first().waitFor();
   assert.equal(await p.locator('.activity-entry[data-kind="academic"]').count(),1);
   assert.equal(await p.locator('.activity-entry[data-kind="career"]').count(),1);
   assert.equal(await p.locator('.activity-entry[data-kind="skills"]').count(),1);
   assert.match(await p.locator('.activity-entry').first().innerText(),/Góc học thuật|5\/12\/2026/);
   for(const width of [1440,768,390,320]){
    await p.setViewportSize({width,height:900});await p.waitForTimeout(80);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await p.setViewportSize({width:1440,height:1000});await p.screenshot({path:`/home/user/pwtest/discovery-cards-${theme}.png`});
   await p.locator('.activity-tile').first().click();await p.locator('.insight-highlights').waitFor();
   assert.match(await p.locator('.activity-overview').innerText(),/privacy-protected data collection/);
   assert.match(await p.locator('.insight-registration').innerText(),/Tham dự tự do/);
   assert.match(await p.locator('.insight-notes').innerText(),/05\/12\/2026/);
   await p.getByRole('button',{name:'Đọc nội dung đầy đủ',exact:false}).click();assert.match(await p.locator('.brief-source-body').innerText(),/ORIGINAL FULL CONTENT/);await p.keyboard.press('Escape');
   await launch.click();assert.equal(chats.length,0);
   await p.screenshot({path:`/home/user/pwtest/chat-start-${theme}.png`});
   await p.locator('.chat-scope-list button').first().click();
   const input=p.getByRole('textbox',{name:'Nhắn cho Sóng'}),send=p.getByRole('button',{name:'Gửi câu hỏi'});
   await input.fill('Mình nên bắt đầu từ đâu?');await send.click();assert.equal(chats.length,0);assert.match(await p.locator('.chat-error').innerText(),/quản trị viên.*máy chủ/);
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('drl_settings')).ai),undefined,'legacy browser AI secrets removed');
   ready=true;await p.getByRole('button',{name:'Đóng chat',exact:true}).click();await launch.click();
   await p.waitForFunction(()=>document.querySelector('.chat-context-bar')?.textContent.includes('AI do máy chủ quản lý'));
   await send.click();await p.waitForFunction(()=>Boolean(document.querySelector('.chat-thinking')));
   await p.keyboard.press('Enter');assert.equal(chats.length,1,'single-flight');
   assert.equal(chats[0].scope,'guide');assert.deepEqual(Object.keys(chats[0]).sort(),['messages','scope']);
   await held();await p.locator('.chat-message.is-assistant').waitFor();
   assert.equal(await p.locator('.chat-message img').count(),0,'AI text cannot inject HTML');
   assert.equal(await p.locator('.chat-message strong').innerText(),'Kho hoạt động');
   await p.locator('.chat-sources summary').click();assert.equal(await p.locator('.chat-sources a').count(),1);
   assert.equal(await p.locator('.chat-sources a').getAttribute('href'),'https://school.test/article');
   for(const [width,height] of [[1440,900],[768,900],[390,844],[320,568]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(100);
    const box=await p.locator('.buddy-chat-panel').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify({width,height,box}));
    const composer=await input.boundingBox();assert.ok(composer.y+composer.height<=box.y+box.height);
    const nav=await p.locator('.mobile-navigation').boundingBox();if(nav&&width<1024)assert.ok(box.y+box.height<=nav.y,'above mobile nav');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await p.screenshot({path:`/home/user/pwtest/chat-mobile-${theme}.png`});
   await p.setViewportSize({width:1440,height:900});await p.getByRole('button',{name:'Mở rộng khung chat'}).click();assert.ok((await p.locator('.buddy-chat-panel').boundingBox()).width>700);await p.getByRole('button',{name:'Thu gọn khung chat'}).click();
   await p.screenshot({path:`/home/user/pwtest/chat-conversation-${theme}.png`});
   fail=true;await input.fill('Câu hỏi lỗi giữ lại');await input.press('Enter');await p.locator('.chat-error').waitFor();assert.equal(await input.inputValue(),'Câu hỏi lỗi giữ lại');
   assert.equal(await p.locator('.chat-message.is-user').count(),1,'failed sends do not duplicate history');
   await input.press('Escape');assert.equal(await p.locator('.buddy-chat-panel').count(),0);assert.equal(await launch.evaluate(e=>e===document.activeElement),true);
   await launch.click();assert.equal(await p.locator('.chat-message.is-assistant').count(),1,'close preserves memory');
   await p.getByRole('button',{name:'Xóa cuộc trò chuyện'}).click();assert.equal(await p.locator('.chat-message').count(),0);
   await p.getByRole('button',{name:'Đổi chủ đề chat'}).click();await p.locator('.chat-scope-list button').nth(1).click();fail=false;await input.fill('Hoạt động học thuật nào?');await input.press('Enter');await p.locator('.chat-thinking').waitFor();assert.equal(chats.at(-1).scope,'activities');await held();await p.locator('.chat-message.is-assistant').waitFor();
   // Stop is explicitly 'stop waiting', never an automatic retry/new charge.
   const previousReplies=await p.locator('.chat-message.is-assistant').count();
   await input.fill('Câu hỏi muốn dừng');await input.press('Enter');await p.locator('.chat-thinking').waitFor();
   const pendingCount=chats.length;
   await p.locator('.chat-composer').evaluate(e=>e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
   assert.equal(chats.length,pendingCount,'repeated submit while pending is ignored');
   await p.getByRole('button',{name:'Dừng chờ AI'}).click();
   await held();await p.waitForTimeout(80);
   assert.equal(await p.locator('.chat-message.is-assistant').count(),previousReplies,'late response after stop is ignored');
   assert.equal(await input.inputValue(),'Câu hỏi muốn dừng');
   await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
   assert.ok(await p.evaluate(()=>!Object.keys(localStorage).some(k=>/chat|message/i.test(k))),'chat not persisted');
   assert.deepEqual(errors,[]);assert.ok(writes.every(w=>w==='chat'));await p.close();
  }
  console.log('PASS colorful semantic cards/light+dark/mobile,real-source summary+registration+deadline,full-source unchanged,opt-in chat,no-key setup,single-flight,AI text+URL safety,sources,error/draft,reopen/reset/scopes,expand/close/focus,mobile keyboard area,no real writes/AI calls');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
