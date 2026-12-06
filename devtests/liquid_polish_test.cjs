// All remote mutations blocked: visual/keyboard regression only.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const out=process.env.POLISH_SCREENSHOTS;if(out)fs.mkdirSync(out,{recursive:true});
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],writes=[];let completed=1;
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:true}));sessionStorage.setItem('drl_crawl_job','polish-fixture');});
 await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET'){writes.push(k);return r.fulfill({status:403,json:{detail:'Blocked write'}});}
 const json=k==='auth/me'?{user:{id:901,username:'fixture',display_name:'Sinh viên thử nghiệm'}}:k==='auth/config'?{google_ready:false}:k==='dashboard'?{profile:{semester:'HK1 2026–2027'},sync_status:{count:1},stats:{n_posts:24,n_activities:5},totals:{min:0,max:0,max_score:100},progress_rows:[]}:k==='activities'?{items:[],total:0}:k==='crawler/jobs/polish-fixture'?{id:'polish-fixture',state:'running',completed,total:6,n_records:12,sources:[],started_at:Date.now()/1000}:{};return r.fulfill({json});});
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await p.locator('.dashboard-hero').waitFor();
 // Freeze the slot at several fractions: the content never shrinks/reflows.
 const bodyHeight=(await p.locator('.quick-start-checklist').boundingBox()).height;
 await p.getByRole('button',{name:'Thu gọn',exact:true}).click();
 const slot=p.locator('.setup-collapse-slot');await slot.evaluate(e=>{window.foldForTest=e.getAnimations().find(a=>a.id==='setup-collapse-slot');window.foldForTest.pause();});
 const heights=[];for(const t of [0,70,140,210,279]){await p.evaluate(t=>window.foldForTest.currentTime=t,t);heights.push((await slot.boundingBox()).height);assert.ok(Math.abs((await p.locator('.quick-start-checklist').boundingBox()).height-bodyHeight)<1);}
 assert.ok(heights.every((v,i)=>i===0||v<heights[i-1]));assert.ok(heights.at(-1)<1);assert.equal(await slot.getAttribute('inert'),'');
 await p.evaluate(()=>{window.foldForTest.finish();});await slot.waitFor({state:'hidden'});
 await p.getByRole('button',{name:'Mở Bắt đầu nhanh'}).click();await p.waitForFunction(()=>!document.querySelector('.setup-collapse-slot').getAnimations().some(a=>a.id==='setup-collapse-slot'));assert.equal(await slot.getAttribute('inert'),null);
 await p.getByRole('button',{name:'Thu gọn',exact:true}).click();await p.getByRole('button',{name:'Mở Bắt đầu nhanh'}).click();await p.waitForFunction(()=>!document.querySelector('.setup-collapse-slot').getAnimations().some(a=>a.id==='setup-collapse-slot'));assert.ok(await p.locator('.quick-start-checklist').isVisible(),'rapid reverse remains usable');
 await p.emulateMedia({reducedMotion:'reduce'});await p.getByRole('button',{name:'Thu gọn',exact:true}).click();assert.equal(await slot.isVisible(),false);await p.getByRole('button',{name:'Mở Bắt đầu nhanh'}).click();assert.equal(await slot.evaluate(e=>e.getAnimations().filter(a=>a.id==='setup-collapse-slot').length),0);
 await p.locator('.account-chip').click();await p.locator('.sync-format-row').waitFor();
 for(const theme of ['dark','light']){await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  const labels=p.locator('.account-overview-label');assert.deepEqual(await labels.allTextContents(),['Tài khoản ĐRL Buddy','Học kỳ trong hồ sơ','Dữ liệu HCMUS']);
  for(const label of await labels.all())assert.equal(await label.evaluate(e=>getComputedStyle(e).fontSize),theme==='dark'?'13px':'12px');assert.equal(await p.locator('.account-session-summary p').evaluate(e=>getComputedStyle(e).fontSize),theme==='dark'?'13px':'12px');
  const help=p.getByRole('button',{name:'Cách lấy file?'});assert.equal(await help.getAttribute('aria-controls'),await p.locator('.sync-json-guide').getAttribute('id'));
  for(const width of [1440,390,320]){await p.setViewportSize({width,height:1000});if(await p.locator('.sync-json-guide').getAttribute('open')!==null)await p.locator('.sync-json-guide summary').click();
   await help.click();assert.equal(await help.getAttribute('aria-expanded'),'true');await p.waitForFunction(()=>document.querySelector('.sync-json-guide summary')===document.activeElement);assert.equal(await p.locator('.sync-json-guide ol li').count(),3);assert.ok(await p.locator('.sync-json-guide a[download]').count());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,0));if(out)await p.screenshot({path:`${out}/account-${theme}.png`});
  await p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true}).click();assert.match(await p.locator('.buddy-chat-panel').evaluate(e=>getComputedStyle(e).backdropFilter),/blur\(24px\)/);if(out)await p.screenshot({path:`${out}/glass-${theme}.png`});await p.getByRole('button',{name:'Đóng chat',exact:true}).click();
 }
 await p.setViewportSize({width:1440,height:1000});await p.locator('[data-nav-id="crawler"]').click();const progress=p.getByRole('progressbar',{name:'Số nguồn đã xử lý',exact:true});await progress.waitFor();assert.equal(await progress.getAttribute('aria-valuenow'),'1');assert.equal(await progress.getAttribute('aria-valuemax'),'6');assert.equal(await progress.evaluate(e=>e.tagName),'DIV');const first=await progress.locator('span').evaluate(e=>getComputedStyle(e).transform);assert.match(first,/0.166/);completed=5;await p.waitForFunction(()=>document.querySelector('.crawler-source-meter').getAttribute('aria-valuenow')==='5');assert.match(await progress.locator('span').evaluate(e=>getComputedStyle(e).transform),/0.833/);if(out)await p.screenshot({path:`${out}/crawler-progress.png`});
 // Every room uses the crawler's height at desktop; compact mobile keeps all copy accessible.
 for(const width of [1440,1024,768,390,320]){let baseline=null;for(const id of ['crawler','warehouse','ingest','schedule','pathway','criteria','ml','settings','account']){await p.setViewportSize({width:1440,height:1000});if(id==='account')await p.locator('.account-chip').click();else await p.locator(`[data-nav-id="${id}"]`).click();await p.locator('.section-banner').waitFor();await p.setViewportSize({width,height:1000});const h=(await p.locator('.section-banner').boundingBox()).height;if(baseline===null)baseline=h;if(id==='account'){assert.equal(await p.locator('.section-banner .account-mission').count(),1);assert.ok(h<400);}else assert.ok(Math.abs(h-baseline)<1,`${id}/${width}: ${h} vs crawler ${baseline}`);}}
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);console.log('PASS help next to schema+real download/3 steps+focus320–1440,13px dark/12px light sentence-case summary,glass light/dark,real1/6→5/6 progress,280ms collapse geometry/no text squeeze/inert/reverse/reduced,banner heights nine rooms320–1440,no errors/writes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
