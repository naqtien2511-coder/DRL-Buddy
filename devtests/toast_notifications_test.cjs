const enterWorkspace=require('./enter_workspace.cjs');
// Real shared ToastProvider compiled into a local-only fixture harness.
// No production test hooks, authentication calls or data writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const project=path.resolve(__dirname,'..'),front=path.join(project,'frontend'),scratch='/home/user/pwtest';
const entry=path.join(scratch,'toast-notifications-harness.jsx'),bundle=path.join(scratch,'toast-notifications-harness.js');
fs.writeFileSync(entry,`import React,{useEffect} from '${front}/node_modules/react/index.js';
import {createRoot} from '${front}/node_modules/react-dom/client.js';
import {ToastProvider,useToast} from '${front}/src/context/ToastContext.jsx';
import HeroForecast from '${front}/src/components/HeroForecast.jsx';
function Lab(){const toast=useToast();useEffect(()=>{window.emitToast=toast;},[toast]);return <div className="ocean-app" data-buddy-motion="on"><main className="dashboard-bento" style={{padding:24,maxWidth:650}}><button id="opener" onClick={()=>toast('Đăng nhập Google thành công','ok')}>Kiểm thử thông báo</button><HeroForecast totals={{min:3,max:5,max_score:120}}/></main></div>;}
const root=createRoot(document.getElementById('root'));root.render(<React.StrictMode><ToastProvider><Lab/></ToastProvider></React.StrictMode>);window.unmountToastLab=()=>root.unmount();`);
execFileSync(path.join(front,'node_modules/.bin/esbuild'),[entry,'--bundle','--format=iife','--jsx=automatic',`--alias:react=${front}/node_modules/react`,`--outfile=${bundle}`],{stdio:'pipe'});
const css=fs.readFileSync(path.join(front,'dist/assets',fs.readdirSync(path.join(front,'dist/assets')).find(f=>f.endsWith('.css'))),'utf8'),js=fs.readFileSync(bundle,'utf8');
(async()=>{
 const b=await chromium.launch();
 try{
  async function lab(theme='dark',motion=true,reduced=false){
   const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:reduced?'reduce':'no-preference'});p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
   await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+1000));
   await p.route('**/__toast_lab',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body style="background:${theme==='dark'?'#0b1828':'#edf5f8'}"><div id="root"></div><script>${js}</script></body></html>`}));
   await p.goto((process.env.BASE_URL||'http://127.0.0.1:20241')+'/__toast_lab');await p.waitForFunction(()=>!!window.emitToast);
   await p.evaluate(m=>document.querySelector('[data-buddy-motion]').dataset.buddyMotion=m?'on':'off',motion);return p;
  }
  const emit=(p,msg,type='ok')=>p.evaluate(([msg,type])=>window.emitToast(msg,type),[msg,type]);
  const closeAll=async p=>{while(await p.locator('.buddy-toast').count()){await p.locator('.buddy-toast-close').first().click();await p.waitForTimeout(260);}};
  for(const theme of ['light','dark']){
   const p=await lab(theme);
   await p.locator('#opener').focus();await p.locator('#opener').click();
   await emit(p,'Không kết nối được máy chủ. Dữ liệu đã lưu vẫn được giữ; bạn có thể thử lại.','err');
   await emit(p,'Đã bỏ đánh dấu tham gia. Bạn có thể hoàn tác thao tác này.','info');
   await p.clock.runFor(340);
   assert.equal(await p.locator('.buddy-toast').count(),3);assert.equal(await p.locator('.buddy-toast[role="alert"]').count(),1);assert.equal(await p.locator('.buddy-toast[role="status"]').count(),2);
   for(const width of [1440,768,390,320]){
    await p.setViewportSize({width,height:1000});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no toast overflow');
    const region=await p.locator('.buddy-toast-region').boundingBox();assert.ok(Math.abs(region.x+region.width/2-width/2)<1,'toast centered on viewport, not main content');assert.ok(region.y<=16,'toast at top');
    for(const toast of await p.locator('.buddy-toast').all()){
     const box=await toast.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=8);
     assert.ok(await toast.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
     const style=await toast.evaluate(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,border:s.borderLeftWidth,font:getComputedStyle(e.querySelector('p')).fontSize,blur:s.backdropFilter,outline:s.borderTopColor,enter:s.animationDuration,ease:s.animationTimingFunction};});
     assert.equal(style.bg,theme==='dark'?'rgba(15, 27, 44, 0.54)':'rgba(246, 253, 255, 0.54)');assert.equal(style.border,'1px');assert.equal(style.font,'14px');assert.equal(style.blur,'blur(20px) saturate(1.55)');assert.equal(style.outline,theme==='dark'?'rgba(192, 229, 246, 0.24)':'rgba(170, 208, 217, 0.56)');assert.equal(style.enter,'0.32s');assert.equal(style.ease,'cubic-bezier(0.22, 1, 0.36, 1)');
     const button=await toast.locator('.buddy-toast-close').boundingBox();assert.ok(button.width>=43&&button.height>=43,'close target remains usable during entrance scale');assert.ok(await toast.locator('.buddy-toast-close').evaluate(e=>parseFloat(getComputedStyle(e).width)>=44&&parseFloat(getComputedStyle(e).height)>=44),'44px untransformed close target');
    }
    if([1440,390].includes(width))await p.screenshot({path:`${scratch}/toast-notifications-${theme}-${width}.png`});
   }
   await p.setViewportSize({width:1440,height:1000});
   // Real backdrop pixels must pass through, not just a CSS blur declaration.
   const material=p.locator('.buddy-toast').first();
   assert.ok(await material.evaluate(e=>getComputedStyle(e).boxShadow.split(/,(?![^()]*\))/).every(layer=>layer.includes('inset'))),'no exterior black/drop shadow');
   await material.evaluate(e=>e.style.animation='none');
   const glassBox=await material.boundingBox(),clip={x:Math.ceil(glassBox.x)+7,y:Math.ceil(glassBox.y)+20,width:4,height:40};
   await p.evaluate(()=>{const e=document.createElement('div');e.id='glass-probe';e.style.cssText='position:fixed;inset:0;z-index:119;pointer-events:none;background:#102a38';document.body.append(e);});
   const darkProbe=`${scratch}/toast-${theme}-backdrop-dark.png`,lightProbe=`${scratch}/toast-${theme}-backdrop-light.png`,blurProbe=`${scratch}/toast-${theme}-backdrop-blur.png`,sharpProbe=`${scratch}/toast-${theme}-backdrop-sharp.png`;
   await p.screenshot({path:darkProbe,clip});await p.locator('#glass-probe').evaluate(e=>e.style.background='#f0cf9e');await p.screenshot({path:lightProbe,clip});
   await p.locator('#glass-probe').evaluate(e=>e.style.background='repeating-linear-gradient(to bottom,#000 0px,#000 4px,#fff 4px,#fff 8px)');await p.screenshot({path:blurProbe,clip});
   await material.evaluate(e=>{e.style.backdropFilter='none';e.style.webkitBackdropFilter='none';});await p.screenshot({path:sharpProbe,clip});
   const pixels=JSON.parse(execFileSync('python',['-c',`from PIL import Image,ImageStat,ImageChops\nimport json,sys\ndef im(p):return Image.open(p).convert('RGB')\ndef edges(p):\n a=im(p);w,h=a.size\n return sum(ImageStat.Stat(ImageChops.difference(a.crop((0,1,w,h)),a.crop((0,0,w,h-1)))).mean)/3\nprint(json.dumps({'through':sum(ImageStat.Stat(ImageChops.difference(im(sys.argv[1]),im(sys.argv[2]))).mean)/3,'blur':edges(sys.argv[3]),'sharp':edges(sys.argv[4])}))`,darkProbe,lightProbe,blurProbe,sharpProbe],{encoding:'utf8'}));
   assert.ok(pixels.through>45,`${theme} real see-through: ${JSON.stringify(pixels)}`);assert.ok(pixels.sharp>15&&pixels.sharp>pixels.blur*3,`${theme} real blur: ${JSON.stringify(pixels)}`);
   console.log(theme,'glass pixels',pixels);
   await material.evaluate(e=>{e.style.removeProperty('backdrop-filter');e.style.removeProperty('-webkit-backdrop-filter');});await p.locator('#glass-probe').evaluate(e=>e.remove());
   const cdp=await p.context().newCDPSession(p);
   for(const [name,value]of [['prefers-reduced-transparency','reduce'],['prefers-contrast','more']]){await cdp.send('Emulation.setEmulatedMedia',{features:[{name,value}]});assert.equal(await material.evaluate(e=>getComputedStyle(e).backdropFilter),'none');assert.equal(await material.evaluate(e=>getComputedStyle(e).backgroundColor),theme==='light'?'rgb(255, 255, 255)':'rgb(16, 32, 51)');}
   await cdp.send('Emulation.setEmulatedMedia',{features:[]});
   // Hover and keyboard affordance have one underline, never an arrow underline.
   const forecast=p.locator('.hero-forecast');await forecast.hover();await p.clock.runFor(250);
   assert.equal(await forecast.locator('.hero-forecast-hint').evaluate(e=>getComputedStyle(e).textDecorationLine),'none');
   assert.equal(await forecast.locator('.buddy-action-arrow').evaluate(e=>getComputedStyle(e).textDecorationLine),'none');
   assert.equal(await forecast.locator('.buddy-action-label').evaluate(e=>getComputedStyle(e,'::after').content),'""');
   // Real exit shrinks the occupied slot; repeated close cannot duplicate removal.
   const slot=p.locator('.buddy-toast-slot').first(),before=await slot.boundingBox();await slot.locator('.buddy-toast-close').click();assert.ok(await slot.evaluate(e=>e.getAnimations().some(a=>a.effect.getTiming().duration===220&&a.effect.getKeyframes().some(f=>f.transform==='translateY(-6px) scale(0.98)'))),'220ms soft vertical scale exit');await p.waitForTimeout(90);
   const during=await slot.boundingBox();assert.ok(during.height<before.height&&during.height>0,'animated occupied-height collapse');
   await p.waitForTimeout(220);assert.equal(await p.locator('.buddy-toast').count(),2);
   await closeAll(p);
   await emit(p,'https://fixture.invalid/'+ 'a'.repeat(700)+' <img src=x onerror=alert(1)>','info');
   await p.setViewportSize({width:320,height:568});assert.ok(await p.locator('.buddy-toast').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'long unbroken text wraps');assert.equal(await p.locator('.buddy-toast img').count(),0,'messages rendered as text');
   await p.evaluate(()=>window.unmountToastLab());await p.clock.runFor(20000);assert.deepEqual(p.errors,[]);await p.close();
  }
  // Timer, queuing, duplicate reset and interaction: deterministic paused clock.
  {
   const p=await lab('dark',false);await emit(p,'First');await emit(p,'Second');await emit(p,'Third');await emit(p,'Queued');assert.equal(await p.locator('.buddy-toast').count(),3);assert.equal(await p.getByText('Queued',{exact:true}).count(),0);
   await p.locator('.buddy-toast-close').first().click();assert.ok(await p.getByText('Queued',{exact:true}).isVisible(),'queued toast starts only when visible');assert.equal(await p.locator('.buddy-toast-timer i').last().evaluate(e=>e.style.transform),'scaleX(1)');await closeAll(p);await emit(p,'First');await p.locator('.buddy-toast').waitFor();
   await p.mouse.move(0,0);await p.clock.runFor(1250);assert.ok(Math.abs(await p.locator('.buddy-toast-timer i').first().evaluate(e=>Number(e.style.transform.match(/scaleX\(([^)]+)/)[1]))-.5)<.02);
   await p.locator('.buddy-toast').first().hover();await p.clock.runFor(5000);assert.equal(await p.locator('.buddy-toast-message').first().innerText(),'First','hover keeps remaining time');
   await p.mouse.move(0,0);await p.locator('.buddy-toast-close').first().focus();await p.clock.runFor(5000);assert.equal(await p.locator('.buddy-toast-message').first().innerText(),'First','keyboard focus pauses timer');
   await p.locator('.buddy-toast-close').first().evaluate(e=>e.blur());await p.clock.runFor(16);await p.clock.runFor(1250);await p.waitForTimeout(30);assert.equal(await p.getByText('First',{exact:true}).count(),0);
   await closeAll(p);await emit(p,'Duplicate','err');await p.clock.runFor(1500);await emit(p,'Duplicate','err');assert.equal(await p.locator('.buddy-toast').count(),1);assert.equal(await p.locator('.buddy-toast-repeat').innerText(),'×2');await p.clock.runFor(2499);assert.equal(await p.locator('.buddy-toast').count(),1);await p.clock.runFor(1);assert.equal(await p.locator('.buddy-toast').count(),0);
   assert.deepEqual(p.errors,[]);await p.close();
  }
  // Action lifecycle, failure/retry and single flight; callback is local only.
  {
   const p=await lab('light',true);await p.evaluate(()=>{window.calls=0;window.emitToast('Đã bỏ đánh dấu tham gia','info',{label:'Hoàn tác',onClick:()=>{window.calls++;return new Promise((resolve,reject)=>{window.resolveAction=resolve;window.rejectAction=reject;});}});});
   const action=p.locator('.buddy-toast-action');await action.click();assert.equal(await action.isDisabled(),true);await p.clock.runFor(12000);assert.equal(await p.locator('.buddy-toast').count(),1,'pending action does not expire');assert.equal(await p.evaluate(()=>window.calls),1);
   await p.evaluate(()=>window.rejectAction(new Error('Fixture action failed')));await p.waitForTimeout(30);assert.match(await p.locator('.buddy-toast-action-error').innerText(),/Sóng chưa thực hiện được/);assert.equal(await action.isEnabled(),true);
   await action.click();await p.evaluate(()=>window.resolveAction());await p.waitForTimeout(260);assert.equal(await p.locator('.buddy-toast').count(),0);assert.equal(await p.evaluate(()=>window.calls),2);assert.deepEqual(p.errors,[]);await p.close();
  }
  for(const [motion,reduced]of [[false,false],[true,true]]){
   const p=await lab('dark',motion,reduced);await emit(p,'Static notification');assert.equal(await p.locator('.buddy-toast').evaluate(e=>getComputedStyle(e).animationName),'none');await p.locator('.buddy-toast-close').click();assert.equal(await p.locator('.buddy-toast').count(),0);assert.deepEqual(p.errors,[]);await p.close();
  }
  // Actual application integration: Google callback and authentication are mocked.
  {
   const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const errors=[],writes=[];let user=null;
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'dark',pageAnim:false}));sessionStorage.setItem('drl_buddy_bubble_entrance_v2','1');window.google={accounts:{id:{initialize:options=>{window.fixtureGoogleCallback=options.callback;},renderButton(){},prompt(){}}}};});
   await p.route('https://accounts.google.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
   await p.route('**/api/v1/**',r=>{
    const endpoint=new URL(r.request().url()).pathname.split('/api/v1/')[1];
    if(r.request().method()!=='GET'){
     writes.push(endpoint);
     if(endpoint==='auth/google'){assert.equal(r.request().postDataJSON().credential,'fixture-no-real-token');user={id:902,display_name:'Harry Cooper',email:'fixture@example.test',google_linked:true};return r.fulfill({json:{user}});}
     return r.fulfill({status:403,json:{detail:'Blocked mutation'}});
    }
    const json=endpoint==='auth/me'?{user}:endpoint==='auth/config'?{google_ready:true,google_client_id:'fixture.apps.googleusercontent.com'}:endpoint==='activities'?{items:[{id:1,title:'Fixture'}],total:5}:endpoint==='schedule'?{items:[]}:endpoint==='dashboard'?{profile:{current_total_score:0,target_score:90},completed:[],stats:{n_activities:5,n_completed:0,n_verified:1,n_posts:8},totals:{min:3,max:5,max_score:120,n_activities:0},progress_rows:[]}:{};
    return r.fulfill({json});
   });
   await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);await p.locator('.account-chip').click();await p.waitForFunction(()=>!!window.fixtureGoogleCallback);
   await p.evaluate(()=>window.fixtureGoogleCallback({credential:'fixture-no-real-token'}));
   await p.locator('.buddy-toast-message').getByText('Đăng nhập Google thành công',{exact:true}).waitFor();
   await p.getByRole('button',{name:'Tổng quan',exact:true}).click();await p.locator('.hero-greeting').waitFor();await p.locator('.buddy-toast').hover();
   await p.screenshot({path:`${scratch}/toast-google-app-dark-1440.png`});
   await p.setViewportSize({width:390,height:1000});await p.locator('.buddy-toast').hover();await p.screenshot({path:`${scratch}/toast-google-app-dark-390.png`});
   const toast=await p.locator('.buddy-toast').boundingBox();assert.ok(toast.x>=0&&toast.x+toast.width<=390);assert.deepEqual(writes,['auth/google']);assert.deepEqual(errors,[]);await p.close();
  }
  console.log('PASS shared toast ok/err/info,translucent54% glass surfaces/20px blur+lit border,top-center320ms enter/220ms soft exit/2500ms timer,44px close,mobile320,long text/XSS,one forecast underline,real animated exit,off/reduce,queue3,timer+hover/focus pause,dedup reset,action pending/fail/retry/single-flight,unmount cleanup,no real APIs');
 }finally{await b.close();fs.rmSync(entry,{force:true});fs.rmSync(bundle,{force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
