const enterWorkspace=require('./enter_workspace.cjs');
// Layout + motion regression fixtures. No real provider call or data write.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
   const nvc='Phòng F207, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, P. Chợ Quán, TP. Hồ Chí Minh)';
   const dhqg='Hội trường B, Trường Đại học Khoa học tự nhiên (Khu đô thị ĐHQG, Phường Đông Hòa, TP. Hồ Chí Minh)';
   const items=Array.from({length:6},(_,i)=>({id:i+1,title:`Hoạt động kiểm thử ${i+1}`,organizer:'HCMUS',location:i%3===0?'Phòng F208':i%3===1?nvc:dhqg,campus:i%3===1?'NVC':i%3===2?'Linh Trung':'',start_time:'2026-12-05 14:00',score_range:'3–5đ',label:'POTENTIAL_DRL',status:'NEEDS_HUMAN_REVIEW',registration_url:'https://forms.gle/fixture',preview:'Nội dung kiểm thử: mời sinh viên tham gia trao đổi học thuật.'}));
   await p.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:true})),theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked write'}});}
    const data=path==='chat/config'?{ready:true,mode:'AI',managed_by:'server'}:path==='auth/me'?{user:null}:path==='auth/config'?{google_ready:false}:path==='dashboard'?{stats:{n_activities:6},profile:{},totals:{},progress_rows:[]}:path==='activities'?{items,total:6}:/^activities\/\d+$/.test(path)?{overview:{has_content:true,intro:'Nội dung kiểm thử hoạt động từ thông báo đã lưu.',source_text:'Nội dung đầy đủ của nguồn.',highlights:[],audience:[],notes:[]}}:{};
    return r.fulfill({json:data});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   await p.getByRole('button',{name:'Kho hoạt động',exact:true}).first().click();await p.locator('.activity-entry').first().waitFor();
   assert.equal(await p.locator('.activity-location').nth(1).innerText(),'Phòng F207 · Cơ sở NVC');
   assert.equal(await p.locator('.activity-location').nth(2).innerText(),'Hội trường B · Cơ sở ĐHQG');
   const bands=[];
   for(let i=0;i<3;i++){
    await p.locator('.activity-tile').nth(i).click();await p.locator('.activity-brief-card').waitFor();
    bands.push((await p.locator('.brief-fact-strip').boundingBox()).height);
    const sizes=await p.locator('.brief-fact-strip > div').evaluateAll(nodes=>nodes.map(e=>e.getBoundingClientRect().height));
    assert.ok(sizes.every(n=>n>=112 && Math.abs(n-sizes[0])<1),JSON.stringify(sizes));
    assert.match(await p.locator('.brief-footer p').innerText(),/Thông tin trích từ bài đã lưu\.\s+Điểm ĐRL cần được xác minh\./);
    if(i===2){
     assert.equal(await p.locator('.brief-place-name').innerText(),'Hội trường B');
     assert.equal(await p.locator('.detail-campus-badge').innerText(),'Cơ sở ĐHQG');
     await p.locator('.detail-address-full summary').click();assert.ok((await p.locator('.detail-address-full').innerText()).includes(dhqg));
     await p.locator('.detail-address-full summary').click();
     await p.screenshot({path:`/home/user/pwtest/polished-dhqg-${theme}.png`});
    }
    // All fact controls remain inside the fixed default tile (not clipped).
    const fact=await p.locator('.brief-fact-place').boundingBox();
    for(const control of await p.locator('.brief-fact-place summary,.brief-fact-place .activity-map-links > *').all()){
     const rect=await control.boundingBox();assert.ok(rect.y+rect.height<=fact.y+fact.height+1,JSON.stringify({fact,rect}));
    }
    await p.getByRole('button',{name:'Quay lại danh sách',exact:true}).click();await p.locator('.activity-tile').first().waitFor();
   }
   assert.ok(bands.every(h=>h===bands[0]),'same default fact-strip height across events');
   const launch=p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true});
   for(const [width,height] of [[1440,900],[390,844],[320,568]]){
    await p.setViewportSize({width,height});await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(80);
    const widget=await launch.boundingBox(),last=await p.locator('.activity-entry-actions').last().boundingBox();
    assert.ok(last.y+last.height<widget.y-10,JSON.stringify({width,last,widget}));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await p.setViewportSize({width:1440,height:900});await launch.click();
   await p.screenshot({path:`/home/user/pwtest/polished-chat-${theme}.png`});
   const shadow=await p.locator('.buddy-chat-panel').evaluate(e=>getComputedStyle(e).boxShadow);assert.notEqual(shadow,'none');
   await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
   // New animations exist only when UI motion AND OS preference permit them.
   await p.emulateMedia({reducedMotion:'no-preference'});await launch.hover();await p.waitForTimeout(120);
   assert.notEqual(await launch.evaluate(e=>getComputedStyle(e).transform),'none');
   assert.equal(await launch.locator('.chat-whale').evaluate(e=>getComputedStyle(e).animationName),'chat-hover-whale');
   await launch.click();assert.equal(await p.locator('.buddy-chat-panel').evaluate(e=>getComputedStyle(e).animationName),'chat-surface-in');
   await p.getByRole('button',{name:'Mở rộng khung chat'}).click();await p.waitForTimeout(320);
   assert.ok((await p.locator('.buddy-chat-panel').boundingBox()).width>700);
   await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
   assert.ok(await p.locator('.buddy-chat-panel').evaluate(e=>e.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.opacity===0||k.opacity==='0'))),'exit animation plays');
   await p.locator('.buddy-chat-panel').waitFor({state:'detached'});
   await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('drl_settings'));s.pageAnim=false;localStorage.setItem('drl_settings',JSON.stringify(s));dispatchEvent(new Event('settings:changed'));});
   await launch.hover();await p.waitForTimeout(40);assert.equal(await launch.evaluate(e=>getComputedStyle(e).transform),'none');
   await launch.click();assert.equal(await p.locator('.buddy-chat-panel').evaluate(e=>getComputedStyle(e).animationName),'none');
   await p.getByRole('button',{name:'Đóng chat',exact:true}).click();assert.equal(await p.locator('.buddy-chat-panel').count(),0);
   assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS NVC+DHQG compact list/details,literal full-address disclosure,equal readable fact tiles,unclipped controls,footer punctuation,bottom-row launcher clearance320–1440,strong chat shadow,hover/entry/resize/exit motion,UI off+OS reduce respected,both themes,no real writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
