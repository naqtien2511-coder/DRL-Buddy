// Synthetic fixtures only: no real AI calls, student data or writes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('drl_settings',JSON.stringify({theme:'light',pageAnim:false,uiSound:true}));window.cues=[];const Native=window.AudioContext;window.AudioContext=class extends Native{createBufferSource(){const node=super.createBufferSource(),start=node.start.bind(node);node.start=(...args)=>{cues.push(node.buffer?.duration);return start(...args);};return node;}};});
 await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await p.route('**/api/v1/**',r=>{const k=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET')return r.fulfill(k==='chat'?{json:{reply:'Câu trả lời thử nghiệm.',mode:'AI',sources:[]}}:{status:403,json:{detail:'Blocked'}});
  return r.fulfill({json:k==='auth/me'?{user:{id:902,username:'fixture',display_name:'Bạn và Buddy',email:'fixture@example.test'}}:k==='chat/config'?{ready:true,mode:'AI'}:k==='auth/config'?{google_ready:false}:k==='dashboard'?{profile:{},stats:{},totals:{},progress_rows:[]}:k==='activities'?{items:[{id:1,title:'Hoạt động minh họa',label:'POTENTIAL_DRL'}],total:1}:{}});
 });
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(p);await p.locator('.hero-greeting').waitFor();
 const cueClick=async(locator,duration)=>{await p.waitForTimeout(85);const before=await p.evaluate(()=>cues.length);await locator.click();await p.waitForTimeout(85);assert.equal(await p.evaluate(()=>cues.length),before+1,'exactly one cue per gesture');const last=await p.evaluate(()=>cues.at(-1));assert.ok(Math.abs(last-duration)<1/44100,`expected ${duration}, got ${last}`);};
 const menuTrigger=p.getByRole('button',{name:'Mở menu tài khoản',exact:true});
 await cueClick(menuTrigger,.235);await cueClick(menuTrigger,.185);
 await cueClick(p.locator('[data-nav-id="settings"]'),.055);
 await cueClick(p.getByRole('switch',{name:'Chuyển động mượt',exact:true}),.170);
 await cueClick(p.getByRole('switch',{name:'Chuyển động mượt',exact:true}),.160);
 await cueClick(p.locator('[data-nav-id="dashboard"]'),.055);
 const launch=p.getByRole('button',{name:'Hỏi Sóng — trợ lý AI',exact:true});await cueClick(launch,.235);
 const panel=p.locator('.buddy-chat-panel');await p.screenshot({path:'/home/user/pwtest/liquid-light-chat.png'});
 await cueClick(p.locator('.chat-scope-list button').first(),.120);
 await cueClick(p.locator('.chat-prompts button').first(),.120);
 await cueClick(p.getByRole('button',{name:'Gửi câu hỏi',exact:true}),.210);await p.locator('.chat-message.is-assistant').waitFor();
 await cueClick(p.getByRole('button',{name:'Xóa cuộc trò chuyện',exact:true}),.180);
 await cueClick(p.getByRole('button',{name:'Mở rộng khung chat',exact:true}),.235);
 await cueClick(p.getByRole('button',{name:'Thu gọn khung chat',exact:true}),.185);
 // Resolver covers remaining actions and distinct stable variants for every nav.
 const source=fs.readFileSync(path.join(__dirname,'../frontend/src/services/uiSoundIntent.js'),'utf8');
 const intents=await p.evaluate(async source=>{const m=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));const cases=[['<button>Lưu hồ sơ</button>','save'],['<button>Xóa mục</button>','delete'],['<button>Tải lại hoạt động</button>','refresh'],['<button>Quay lại</button>','back'],['<button>Trang sau</button>','next'],['<button aria-pressed="false">Bộ lọc</button>','select'],['<button>Tùy chọn khác</button>','tap'],['<details><summary>Chi tiết</summary></details>','open'],['<details open><summary>Chi tiết</summary></details>','close']];return {cases:cases.map(([html,expected])=>{const wrap=document.createElement('div');wrap.innerHTML=html;const el=wrap.querySelector('button,summary');return [m.uiSoundIntent(el),expected];}),variants:[...document.querySelectorAll('[data-nav-id]')].map(el=>[m.controlVariant(el),m.controlVariant(el)])};},source);
 for(const [actual,expected] of intents.cases)assert.equal(actual,expected);for(const [a,b] of intents.variants)assert.equal(a,b);assert.equal(new Set(intents.variants.map(v=>v[0])).size,intents.variants.length);
 // Native checkbox click preactivation: checked is already true at capture.
 await p.evaluate(()=>{const box=document.createElement('input');box.type='checkbox';box.id='sound-check';box.style.cssText='position:fixed;left:300px;top:20px;width:40px;height:40px;z-index:999';document.body.append(box);});
 await cueClick(p.locator('#sound-check'),.170);await cueClick(p.locator('#sound-check'),.160);await p.locator('#sound-check').evaluate(e=>e.remove());
 // Light glass must sample outside content, not just advertise a CSS filter.
 const box=await panel.boundingBox();await p.evaluate(box=>{const probe=document.createElement('div');probe.id='probe';probe.style.cssText=`position:fixed;pointer-events:none;z-index:64;left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;background:repeating-linear-gradient(to bottom,#000 0px,#000 4px,#fff 4px,#fff 8px)`;document.body.append(probe);},box);
 const clip={x:Math.ceil(box.x)+4,y:Math.ceil(box.y)+140,width:6,height:96};const blurred='/home/user/pwtest/liquid-light-chat-blur.png',sharp='/home/user/pwtest/liquid-light-chat-sharp.png';
 await p.screenshot({path:blurred,clip});await panel.evaluate(e=>{e.style.backdropFilter='none';e.style.webkitBackdropFilter='none';});await p.screenshot({path:sharp,clip});
 const measures=JSON.parse(execFileSync('python',['-c',`from PIL import Image,ImageStat,ImageChops\nimport json,sys\ndef edges(path):\n im=Image.open(path).convert('RGB');w,h=im.size\n return sum(ImageStat.Stat(ImageChops.difference(im.crop((0,1,w,h)),im.crop((0,0,w,h-1)))).mean)/3\nprint(json.dumps({'blur':edges(sys.argv[1]),'sharp':edges(sys.argv[2])}))`,blurred,sharp],{encoding:'utf8'}));
 assert.ok(measures.sharp>10&&measures.sharp>measures.blur*3,`real chat backdrop: ${JSON.stringify(measures)}`);
 await p.locator('#probe').evaluate(e=>e.remove());await panel.evaluate(e=>{e.style.removeProperty('backdrop-filter');e.style.removeProperty('-webkit-backdrop-filter');});
 // Light gets a clearer shell; dark retains its previous material exactly.
 for(const theme of ['light','dark']){await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  assert.equal(await panel.evaluate(e=>getComputedStyle(e).backgroundColor),theme==='light'?'rgba(246, 252, 255, 0.6)':'rgba(15, 28, 46, 0.76)');
  assert.equal(await panel.evaluate(e=>getComputedStyle(e).backdropFilter),'blur(24px) saturate(1.6)');
  for(const width of [1440,768,390,320]){await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const bounds=await panel.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1);assert.ok(bounds.y>=0&&bounds.y+bounds.height<=900);}
 }
 await p.evaluate(()=>document.documentElement.dataset.theme='light');await p.setViewportSize({width:390,height:900});await p.screenshot({path:'/home/user/pwtest/liquid-light-chat-mobile.png'});
 const cdp=await p.context().newCDPSession(p);for(const feature of ['prefers-reduced-transparency','prefers-contrast']){await cdp.send('Emulation.setEmulatedMedia',{features:[{name:feature,value:feature==='prefers-contrast'?'more':'reduce'}]});assert.equal(await panel.evaluate(e=>getComputedStyle(e).backdropFilter),'none');assert.equal(await panel.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');}
 await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});assert.equal(await panel.evaluate(e=>getComputedStyle(e).backdropFilter),'none');
 assert.deepEqual(errors,[]);console.log('PASS semantic liquid actions, distinct stable nav variants, checkbox preactivation, real light chat blur pixels',measures,'light/dark320–1440, reduced transparency/contrast/forced colors');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
