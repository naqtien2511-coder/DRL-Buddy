// Synthetic inventory only; no live mutations.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 const items=Array.from({length:12},(_,i)=>({id:i+1,title:`Hoạt động minh họa ${i+1}`,label:'POTENTIAL_DRL',status:'NONE'}));
 await p.route('**/api/v1/**',r=>{const key=new URL(r.request().url()).pathname.split('/api/v1/')[1];if(r.request().method()!=='GET'){writes.push(key);return r.fulfill({status:403,json:{detail:'Blocked'}});}return r.fulfill({json:key==='auth/me'?{user:{id:902,username:'fixture',display_name:'Bạn và Sóng'}}:key==='auth/config'?{google_ready:false}:key==='activities'?(new URL(r.request().url()).searchParams.get('q')?{items:[],total:0}:{items,total:12}):key==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:key==='criteria'?{items:[]}:{}});});
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);await p.locator('[data-nav-id="warehouse"]').click();const filters=p.locator('.warehouse-filters');await filters.waitFor();
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  for(const width of [1440,1024,768,390,320]){
   await p.setViewportSize({width,height:1000});await p.evaluate(()=>scrollTo(0,0));
   const style=await filters.evaluate(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,blur:s.backdropFilter,pos:s.position};});
   assert.equal(style.bg,theme==='dark'?'rgba(15, 23, 42, 0.4)':'rgba(248, 253, 255, 0.44)');assert.equal(style.blur,'blur(20px)');assert.equal(style.pos,'sticky');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no overflow');
   assert.ok(await filters.locator('input').evaluate(e=>!getComputedStyle(e).backgroundColor.startsWith('rgba')),'search input remains opaque');
  }
  await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,document.querySelector('.warehouse-filters').getBoundingClientRect().top+scrollY+100));
  assert.ok(Math.abs((await filters.boundingBox()).y-16)<1,'sticky position preserved');
  await filters.screenshot({path:`/home/user/previews/Buddy-warehouse-filter-${theme}.png`});
  // Compare uniform backdrops in an empty shell padding strip: real see-through.
  const box=await filters.boundingBox(),clip={x:Math.ceil(box.x)+5,y:Math.ceil(box.y)+12,width:5,height:70};
  await p.evaluate(()=>{const e=document.createElement('div');e.id='probe';e.style.cssText='position:fixed;inset:0;background:#102030;z-index:19;pointer-events:none';document.querySelector('.warehouse-list').append(e);});
  const a=`/home/user/pwtest/filter-${theme}-a.png`,c=`/home/user/pwtest/filter-${theme}-b.png`;
  await p.screenshot({path:a,clip});await p.locator('#probe').evaluate(e=>e.style.background='#e0cfad');await p.screenshot({path:c,clip});
  const delta=+execFileSync('python',['-c',`from PIL import Image,ImageStat,ImageChops\nimport sys\nprint(sum(ImageStat.Stat(ImageChops.difference(Image.open(sys.argv[1]).convert('RGB'),Image.open(sys.argv[2]).convert('RGB'))).mean)/3)`,a,c],{encoding:'utf8'});assert.ok(delta>50,`${theme} real backdrop visible: ${delta}`);await p.locator('#probe').evaluate(e=>e.remove());
  const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});assert.equal(await filters.evaluate(e=>getComputedStyle(e).backdropFilter),'none');assert.ok(await filters.evaluate(e=>!getComputedStyle(e).backgroundColor.startsWith('rgba')));await cdp.send('Emulation.setEmulatedMedia',{features:[]});
 }
 const search=filters.locator('input');await search.fill('khong-co-ket-qua-fixture');await p.waitForTimeout(450);assert.equal(await p.locator('.activity-tile').count(),0);await search.fill('');await p.locator('.activity-tile').first().waitFor();assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 console.log('PASS warehouse shell44%light/40%dark, real backdrop visible, opaque input, sticky16px, light/dark320–1440, reduced-transparency fallback, search works, no errors/writes');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
