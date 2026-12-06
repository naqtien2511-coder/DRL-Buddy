const enterWorkspace=require('./enter_workspace.cjs');
// All API writes blocked. Backdrop probe uses synthetic stripes, not user data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const theme of ['light','dark']){
   const p=await b.newPage({viewport:{width:1568,height:1000},reducedMotion:'reduce'});
   const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(theme=>localStorage.setItem('drl_settings',JSON.stringify({theme,pageAnim:false})),theme);
   await p.route('**/api/v1/**',r=>{
    const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){writes.push(path);return r.fulfill({status:403,json:{detail:'Blocked write'}});}
    const json=path==='auth/me'?{user:{id:902,username:'fixture',display_name:'Harry Cooper',email:'fixture@example.test'}}:path==='auth/config'?{google_ready:false}:path==='dashboard'?{profile:{},stats:{n_posts:24,n_activities:5},totals:{min:0,max:0,max_score:100},progress_rows:[]}:path==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);
   const trigger=p.getByRole('button',{name:'Mở menu tài khoản',exact:true});
   for(const width of [1568,1024,768,390,320]){
    await p.setViewportSize({width,height:900});await trigger.click();const menu=p.getByRole('menu',{name:'Tài khoản',exact:true});
    const s=await menu.evaluate(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,filter:s.backdropFilter,webkit:s.webkitBackdropFilter,border:s.borderTopColor};});
    assert.equal(s.bg,theme==='dark'?'rgba(15, 23, 42, 0.62)':'rgba(248, 253, 255, 0.62)');
    assert.equal(s.filter,'blur(24px) saturate(1.6)');if(s.webkit)assert.equal(s.webkit,s.filter);
    assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname,'../frontend/src/liquid-finishing.css'),'utf8'),/-webkit-backdrop-filter:blur\(24px\) saturate\(160%\)/);
    for(const sel of ['.account-menu-identity','.account-identity','.account-identity-copy','.account-identity-status','.account-menu-action-copy','.account-menu-action-icon']){
     assert.equal(await menu.locator(sel).first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)',`${sel} transparent`);
    }
    // Autofocus should tint, not paint a solid block over the glass.
    await p.keyboard.press('Home');
    assert.equal(await menu.getByRole('menuitem').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(20, 184, 166, 0.1)');
    const ancestors=await menu.evaluate(e=>{const a=[];for(let n=e.parentElement;n;n=n.parentElement){const s=getComputedStyle(n);a.push({name:n.className,opacity:s.opacity,filter:s.filter,backdrop:s.backdropFilter,transform:s.transform,will:s.willChange,overflow:s.overflow});}return a;});
    for(const a of ancestors){assert.equal(a.opacity,'1',JSON.stringify(a));assert.equal(a.filter,'none',JSON.stringify(a));assert.equal(a.backdrop,'none',JSON.stringify(a));assert.equal(a.transform,'none',JSON.stringify(a));assert.equal(a.will,'auto',JSON.stringify(a));assert.notEqual(a.overflow,'hidden',JSON.stringify(a));}
    const box=await menu.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width&&box.y+box.height<=900);
    await p.keyboard.press('End');assert.match(await p.evaluate(()=>document.activeElement.textContent),/Đăng xuất/);
    await p.keyboard.press('Escape');assert.equal(await menu.count(),0);assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
    const note=await p.locator('.forecast-summary-note').evaluate(e=>{const s=getComputedStyle(e);return {text:e.textContent,height:e.getBoundingClientRect().height,line:parseFloat(s.lineHeight),width:e.clientWidth,scroll:e.scrollWidth};});
    assert.equal(note.text,'Điểm ước tính tạm thời');assert.ok(note.height<=note.line+1,`single line ${width}: ${JSON.stringify(note)}`);assert.ok(note.scroll<=note.width+1,'no caption clipping');
    assert.match(await p.locator('.forecast-summary-card').getAttribute('aria-label'),/không phải điểm chính thức/);
   }
   await p.setViewportSize({width:1568,height:1000});await trigger.click();
   const menu=p.getByRole('menu',{name:'Tài khoản',exact:true});
   await p.screenshot({path:`/home/user/pwtest/account-glass-material-${theme}.png`});
   // Verify real pixels: blur must sample an unrelated sibling behind toolbar,
   // not merely expose a correct computed backdrop-filter string.
   const box=await menu.boundingBox();
   await p.evaluate(box=>{
    const probe=document.createElement('div');probe.id='glass-test-probe';
    probe.style.cssText=`position:fixed;pointer-events:none;z-index:49;left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;background:repeating-linear-gradient(to bottom,#000 0px,#000 4px,#fff 4px,#fff 8px)`;
    document.body.append(probe);
   },box);
   const clip={x:Math.ceil(box.x)+5,y:Math.ceil(box.y)+28,width:6,height:96};
   const blurred=`/home/user/pwtest/account-glass-probe-${theme}-blur.png`,sharp=`/home/user/pwtest/account-glass-probe-${theme}-sharp.png`;
   await p.screenshot({path:blurred,clip});
   await menu.evaluate(e=>{e.style.backdropFilter='none';e.style.webkitBackdropFilter='none';});
   await p.screenshot({path:sharp,clip});
   const measures=JSON.parse(execFileSync('python',['-c',`from PIL import Image,ImageStat,ImageChops\nimport json,sys\ndef edges(path):\n im=Image.open(path).convert('RGB');w,h=im.size\n return sum(ImageStat.Stat(ImageChops.difference(im.crop((0,1,w,h)),im.crop((0,0,w,h-1)))).mean)/3\nprint(json.dumps({'blur':edges(sys.argv[1]),'sharp':edges(sys.argv[2])}))`,blurred,sharp],{encoding:'utf8'}));
   assert.ok(measures.sharp>10&&measures.sharp>measures.blur*3,`actual outside-backdrop blur: ${JSON.stringify(measures)}`);
   await menu.evaluate(e=>{e.style.removeProperty('backdrop-filter');e.style.removeProperty('-webkit-backdrop-filter');});
   await p.evaluate(()=>document.getElementById('glass-test-probe').remove());
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});
   assert.equal(await menu.evaluate(e=>getComputedStyle(e).backdropFilter),'none');
   assert.equal(await menu.evaluate(e=>getComputedStyle(e).backgroundColor),theme==='dark'?'rgb(16, 32, 51)':'rgb(255, 255, 255)');
   assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS actual outside-toolbar backdrop pixels,62% dark/62% light icy tint,24px+160%+webkit,transparent identity/focus tint,unblocked ancestors,z-order,bounds+keyboard320–1568,single-line forecast note+retained disclaimer,reduced-transparency,no writes');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
