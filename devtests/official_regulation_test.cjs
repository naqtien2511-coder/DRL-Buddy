// Synthetic API only: never reads/writes a real profile or authenticated session.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const errors=[],writes=[];
  // Build a minimal representative reference; backend has full transcription tests.
  const regulation={source_url:'https://hcmus.edu.vn/wp-content/uploads/2026/06/QD-1028-2739-QC-DRL-2020_2023.pdf',
   groups:[['Học tập và nghiên cứu khoa học',30],['Chấp hành nội quy, quy chế của Nhà trường',20],['Hoạt động chính trị, xã hội, văn hóa và thể thao',25],['Xây dựng và phát triển cộng đồng',25],['Các nội dung khuyến khích cộng thêm',30]].map(([name,max_score],i)=>({code:`TC_${i+1}`,name,max_score,category:`${i+1}. ${name}`,rules:[{code:i===3?'4.7':`${i+1}.1`,title:i===3?'Thành viên Ban cán sự lớp được đánh giá hoàn thành tốt nhiệm vụ trở lên':name,points:i===3?'+10 điểm tại học kỳ đánh giá':'+15 điểm',note:'Có xác nhận của đơn vị có thẩm quyền.',amended_2023:i===0}]})),
   deductions:[{code:'6.7',title:'Đoàn viên không hoàn thành nhiệm vụ',points:'−5 điểm/lần',amended_2023:true}],classifications:[{min:90,label:'Xuất sắc'},{min:null,label:'Kém'}],notes:['Tổng tối đa 100 điểm.']};
  let profile={student_id:'FIXTURE',semester:'HK_EVALUATION',target_score:90,current_total_score:50,officer_role:'none'};
  const labels={SELF_DECLARED:'Tự khai'};
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',introSound:false,pageAnim:false})));
  await page.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
  await page.route('**/api/v1/**',async route=>{
   const req=route.request(),key=new URL(req.url()).pathname.split('/api/v1/')[1];
   if(req.method()!=='GET'){
    if(key!=='profile')return route.fulfill({status:403,json:{detail:'Synthetic fixture blocks background writes'}});
    writes.push(key);
    profile={...profile,...req.postDataJSON()};return route.fulfill({json:{profile,score_type_labels:labels}});
   }
   const bonus=profile.officer_role==='class_committee'&&['completed_well','completed_excellent'].includes(profile.officer_assessment)&&profile.officer_score_status==='not_included'?10:0;
   const rows=regulation.groups.map(g=>({criterion_code:g.code,name:g.name,max_score:g.max_score,pred_min:g.code==='TC_4'?bonus:0,pred_max:g.code==='TC_4'?bonus:0,n_activities:0,officer_bonus:g.code==='TC_4'?bonus:0}));
   const json=key==='auth/me'?{user:{id:998,username:'fixture',display_name:'Fixture',has_password:true}}:key==='auth/config'?{google_ready:false}:key==='dashboard'?{profile,stats:{n_activities:0},totals:{min:bonus,max:bonus,max_score:100,n_activities:0,officer_bonus:bonus},progress_rows:rows,sync_status:{count:0},score_type_labels:labels}:key==='criteria'?{items:regulation.groups,regulation}:key==='activities'?{items:[],total:0}:{};
   return route.fulfill({json});
  });
  const go=async id=>{
   if(page.viewportSize().width<1024){await page.locator('[data-mobile-nav="more"]').click();await page.locator(`[data-mobile-menu="${id}"]`).click();}
   else if(id==='account')await page.locator('.account-chip').click();else await page.locator(`[data-nav-id="${id}"]`).click();
   await page.locator(`[data-page="${id}"]`).waitFor();
  };
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});
  await go('account');await page.locator('.profile-card[aria-busy="false"]').waitFor();
  const disclosure=page.getByTestId('officer-declaration');
  assert.equal(await disclosure.getAttribute('open'),null,'default compact/closed');
  await disclosure.locator('summary').click();
  await page.getByLabel('Vai trò cán bộ',{exact:true}).selectOption('class_committee');
  await page.getByLabel('Đánh giá cán bộ lớp',{exact:true}).selectOption('completed_well');
  assert.match(await page.locator('.officer-forecast-note').innerText(),/Chưa cộng/);
  await page.getByLabel('Trạng thái điểm cán bộ',{exact:true}).selectOption('not_included');
  assert.match(await page.locator('.officer-forecast-note').innerText(),/\+10 điểm nhóm 4/);
  for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){
   await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
   await page.setViewportSize({width,height:1000});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`account ${theme}/${width} no overflow`);
  }
  await page.setViewportSize({width:1440,height:1000});
  const saved=page.waitForResponse(r=>r.url().endsWith('/api/v1/profile')&&r.request().method()==='PUT'&&r.status()===200);
  await page.locator('.profile-save').click();await saved;await page.locator('.profile-save:not(:disabled)').waitFor();
  assert.equal(profile.officer_score_status,'not_included');assert.equal(profile.current_total_score,50);
  await go('dashboard');await page.getByTestId('officer-forecast').waitFor();
  assert.match(await page.getByTestId('officer-forecast').innerText(),/tự khai, chờ duyệt/);
  assert.match(await page.locator('.hero-forecast-value').innerText(),/10/);
  assert.equal(await page.locator('.forecast-empty').count(),0,'no misleading zero progress empty state');
  await go('criteria');await page.locator('.regulation-reference').waitFor();
  const search=page.getByPlaceholder('Tìm mã, tên tiêu chí hoặc minh chứng…');
  await search.fill('4.7');assert.equal(await page.locator('.regulation-group').count(),1);
  assert.match(await page.locator('.regulation-points').innerText(),/\+10đ/);assert.match(await page.locator('.regulation-points').innerText(),/tại học kỳ đánh giá/);
  for(const theme of ['dark','light'])for(const width of [1440,1024,768,390,320]){
   await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await page.setViewportSize({width,height:1000});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`reference ${theme}/${width} no overflow`);
  }
  await search.fill('6.7');assert.match(await page.locator('.regulation-rules').innerText(),/−5/);
  await page.setViewportSize({width:1440,height:1000});await go('account');
  await page.locator('.profile-card[aria-busy="false"]').waitFor();
  await page.getByTestId('officer-declaration').locator('summary').click();
  assert.equal(await page.getByLabel('Trạng thái điểm cán bộ',{exact:true}).inputValue(),'not_included','declaration restored from profile');
  await page.getByLabel('Trạng thái điểm cán bộ',{exact:true}).selectOption('included');
  await page.locator('.profile-save').click();await page.waitForTimeout(100);
  await go('dashboard');await page.locator('.hero-forecast-value').waitFor();
  assert.equal(await page.getByTestId('officer-forecast').count(),0,'included score is never added again');
  assert.match(await page.locator('.hero-forecast-value strong').innerText(),/^0$/);
  assert.equal(profile.current_total_score,50);
  assert.deepEqual(errors,[]);assert.deepEqual(writes,['profile','profile']);
  console.log('PASS official regulation/profile forecast, +10 group4, zero-activity state, search4.7/6.7, 320–1440/light+dark, only synthetic write');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
