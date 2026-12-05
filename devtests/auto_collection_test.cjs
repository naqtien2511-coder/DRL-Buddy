const enterWorkspace=require('./enter_workspace.cjs');
// Complete onboarding collection flow, mocked API only. Never crawl or mutate real data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  async function scenario(mode,viewport={width:390,height:844}){
   const context=await b.newContext({viewport,reducedMotion:'reduce'}),p=await context.newPage();
   let finished=false,starts=0,bootstrap=0;const writes=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
   const item={id:990,title:'Hoạt động mới tìm được',label:'POTENTIAL_DRL',status:'NONE',organizer:'Nguồn trường'};
   const makeJob=()=>({id:'auto-fixture',state:finished?'done':'running',started_at:Date.now()/1000,completed:finished?1:0,total:1,n_records:finished?1:0,sources:[{key:'test',name:'Nguồn kiểm thử',state:finished?(mode==='partial'?'error':'done'):'fetching',collected:finished?1:0}],result:{status:[],saved:{n_activities:mode==='success'||mode==='partial'?1:0},n_records:finished?1:0}});
   await p.route('**/api/v1/**',r=>{
    const u=new URL(r.request().url()),path=u.pathname.split('/api/v1/')[1],method=r.request().method();
    if(method!=='GET'){
     writes.push(path);
     if(path==='crawler/bootstrap'){
      bootstrap++;
      if(mode==='cooldown')return r.fulfill({json:{state:'cooldown',retry_at:Date.now()/1000+1800}});
      starts++;return r.fulfill({json:{state:'running',job:makeJob()}});
     }
     if(path==='crawler/jobs'){starts++;finished=false;return r.fulfill({json:makeJob()});}
     return r.fulfill({status:403,json:{detail:'Unexpected write blocked'}});
    }
    let data;
    if(path==='auth/me')data={user:null};
    if(path==='schedule')data={items:[]};
    if(path==='auth/config')data={google_ready:false};
    if(path==='activities'){
     const hasData=mode==='existing'||(finished&&['success','partial'].includes(mode));
     const list=hasData&&!u.searchParams.get('q')?[item]:[];data={items:list,total:list.length};
    }
    if(path==='dashboard')data={profile:{},stats:{},totals:{},progress_rows:[]};
    if(path==='crawler/jobs/auto-fixture')data=makeJob();
    if(path==='crawler/sources')data={sources:[],supported_sources:[{key:'test',name:'Nguồn kiểm thử'}],stats:{}};
    return data!==undefined?r.fulfill({json:data}):r.continue();
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const notice=p.getByRole('region',{name:'Tự tìm hoạt động đầu tiên'});
   const warehouse=async()=>{
    if(viewport.width<1024)await p.locator('[data-mobile-nav="warehouse"]').click();
    else await p.getByRole('button',{name:'Kho hoạt động',exact:true}).click();
    await p.locator('.warehouse-list').waitFor();
   };
   if(mode==='existing'){
    await warehouse();await p.locator('[data-activity-id="990"]').waitFor();
    await p.getByRole('textbox',{name:'Tìm hoạt động của bạn'}).fill('không khớp');
    await p.getByText('Chưa tìm thấy hoạt động phù hợp',{exact:true}).waitFor();
    assert.equal(bootstrap,0);assert.equal(starts,0);assert.equal(await notice.count(),0);
   }else if(mode==='cooldown'){
    await notice.getByText('Kho vẫn chưa có hoạt động',{exact:true}).waitFor();
    assert.equal(starts,0);await warehouse();
    assert.equal(await p.getByText('Chưa tìm thấy hoạt động phù hợp',{exact:true}).count(),0);
    await p.waitForTimeout(2200);assert.equal(bootstrap,1);
    await notice.getByRole('button',{name:'Thử thu thập lại',exact:true}).click();
    await notice.getByText('Buddy đang tìm hoạt động đầu tiên cho bạn',{exact:true}).waitFor();assert.equal(starts,1);
   }else{
    await notice.getByText('Buddy đang tìm hoạt động đầu tiên cho bạn',{exact:true}).waitFor();
    assert.equal(starts,1);await warehouse();assert.equal(starts,1);
    assert.equal(await p.getByText('Chưa tìm thấy hoạt động phù hợp',{exact:true}).count(),0);
    const box=await notice.boundingBox();assert.ok(box.y>=60&&box.y<150);
    await p.screenshot({path:`/home/user/pwtest/auto-collection-running-${viewport.width}.png`});
    // Reload resumes the same session ID using GET only, never another POST.
    await p.reload({waitUntil:'networkidle'});await enterWorkspace(p);await notice.waitFor();assert.equal(starts,1);assert.equal(bootstrap,1);
    await warehouse();finished=true;
    if(mode==='success'||mode==='partial'){
     await notice.getByText('Kho hoạt động đã sẵn sàng',{exact:true}).waitFor();
     await p.locator('[data-activity-id="990"]').waitFor();
     if(mode==='partial')assert.match(await notice.innerText(),/1\/1 nguồn gặp lỗi/);
     await p.evaluate(()=>document.documentElement.dataset.theme='light');
     await p.screenshot({path:`/home/user/pwtest/auto-collection-ready-${viewport.width}.png`});
     const tile=await p.locator('.activity-title').boundingBox();
     if(viewport.width<1024){const bar=await p.locator('.mobile-navigation').boundingBox();assert.ok(tile.y+tile.height<bar.y,'new activity visible above fold after completion');await p.locator('[data-mobile-nav="dashboard"]').click();}
     else await p.getByRole('button',{name:'Tổng quan',exact:true}).click();
     await notice.getByRole('button',{name:'Xem kho',exact:true}).click();assert.equal(await notice.count(),0);
    }else{
     await notice.getByText('Đã quét xong, chưa tìm được hoạt động mới',{exact:true}).waitFor();
     assert.ok(await notice.getByRole('button',{name:'Dán bài đăng để thêm',exact:true}).isVisible());
     await p.waitForTimeout(2200);assert.equal(starts,1);
     await notice.getByRole('button',{name:'Dán bài đăng để thêm',exact:true}).click();await p.locator('.ingest-textarea').waitFor();
    }
   }
   assert.ok(writes.every(path=>['crawler/bootstrap','crawler/jobs'].includes(path)));assert.deepEqual(errors,[]);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no overflow');
   await context.close();
  }
  for(const mode of ['success','empty','partial','cooldown','existing'])await scenario(mode);
  await scenario('success',{width:320,height:568});
  await scenario('success',{width:1440,height:900});
  console.log('PASS automatic Home+Warehouse start,StrictMode+route+reload single flight,real list refresh,zero/partial/cooldown+explicit retry,existing filtered-empty skip,mobile320/390+desktop,no unintended writes/errors');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
