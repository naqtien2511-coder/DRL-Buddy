const enterWorkspace=require('./enter_workspace.cjs');
// Static/mock provider errors only. No credentials, external AI or data writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const cases=[{"status": 404, "message": "Không tìm thấy mô hình hoặc đường dẫn AI đang cấu hình (404). Quản trị viên cần kiểm tra DRL_AI_MODEL có khả dụng và hỗ trợ tạo nội dung với khóa/dự án này. Bật billing hoặc nâng cấp Render không phải cách sửa mặc định cho lỗi này."}, {"status": 429, "message": "Nhà cung cấp AI đang giới hạn tốc độ hoặc hạn mức (429). Hãy chờ trước khi thử lại; nếu vẫn lỗi, quản trị viên cần kiểm tra quota của dự án và mô hình. Ứng dụng không tự bật thanh toán."}, {"status": 401, "message": "Kết nối AI của máy chủ chưa được xác thực (401). Quản trị viên cần kiểm tra hoặc thay API key; bạn không cần nhập khóa tại đây."}, {"status": 403, "message": "Nhà cung cấp từ chối quyền truy cập AI (403). Quản trị viên cần kiểm tra quyền của khóa, dự án và điều kiện truy cập; chưa thể kết luận phải bật thanh toán."}, {"status": 503, "message": "Nhà cung cấp AI đang gặp lỗi tạm thời (5xx). Bạn thử lại sau nhé."}];
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   for(const viewport of [{width:320,height:568},{width:390,height:844},{width:1440,height:900}]){
    const p=await browser.newPage({viewport,reducedMotion:'reduce'});
    const errors=[];let selected=cases[0],calls=0;
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme})),theme);
    await p.route('**/api/v1/**',async route=>{
     const path=new URL(route.request().url()).pathname.split('/api/v1/')[1];
     if(route.request().method()!=='GET'){
      if(path!=='chat')return route.fulfill({status:403,json:{detail:'Blocked unrelated write in test'}});
      calls++;
      return route.fulfill({status:502,json:{detail:selected.message}});
     }
     const data=path==='chat/config'?{ready:true,mode:'AI',managed_by:'server'}:path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='activities'?{items:[],total:0}:path==='dashboard'?{profile:{},stats:{n_activities:0,n_posts:0},totals:{},progress_rows:[]}:{};
     return route.fulfill({json:data});
    });
    await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
    await p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true}).click();
    await p.locator('.chat-scope-list button').first().click();
    await p.waitForFunction(()=>document.querySelector('.chat-context-bar')?.textContent.includes('AI do máy chủ quản lý'));
    const input=p.getByRole('textbox',{name:'Nhắn cho Sóng'});
    for(const item of cases){
     selected=item;const before=calls;const question=`Câu hỏi thử lỗi ${item.status}`;
     await input.fill(question);await p.getByRole('button',{name:'Gửi câu hỏi',exact:true}).click();
     await p.waitForFunction(text=>document.querySelector('.chat-error')?.textContent===text,item.message);
     await p.waitForTimeout(80);
     assert.equal(calls,before+1,'no automatic retry or paid fallback');
     assert.equal(await input.inputValue(),question,'draft preserved');
     assert.equal(await p.locator('.chat-message').count(),0,'failed request not added to history');
     const panel=await p.locator('.buddy-chat-panel').boundingBox();
     const composer=await p.locator('.chat-composer').boundingBox();
     const alert=await p.locator('.chat-error').boundingBox();
     assert.ok(panel.x>=0&&panel.y>=0&&panel.x+panel.width<=viewport.width+1&&panel.y+panel.height<=viewport.height+1);
     assert.ok(composer.y+composer.height<=panel.y+panel.height+1,'composer visible');
     assert.ok(alert.height<=131&&alert.y+alert.height<=composer.y+1,'long error scrolls above composer');
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
    }
    assert.deepEqual(errors,[]);await p.close();
   }
  }
  console.log('PASS AI HTTP diagnostics: 404/429/401/403/5xx, light/dark, 320/390/1440px, draft preserved, bounded long error, composer accessible, no retries/writes/real AI');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
