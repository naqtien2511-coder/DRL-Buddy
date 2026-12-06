// All API calls intercepted. No student data is read or written.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const enterWorkspace=require('./enter_workspace.cjs');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  if(!localStorage.getItem('drl_settings'))localStorage.setItem('drl_settings',JSON.stringify({pageAnim:true,uiSound:true}));sessionStorage.setItem('drl_bubble_entrance_seen','1');
  window.audioLog={contexts:[],osc:0,noise:0,durations:[]};const Native=window.AudioContext;
  if(Native)window.AudioContext=class extends Native{constructor(...args){super(...args);window.audioLog.contexts.push(this);}createOscillator(){window.audioLog.osc++;return super.createOscillator();}createBufferSource(){window.audioLog.noise++;const node=super.createBufferSource(),start=node.start.bind(node);node.start=(...args)=>{audioLog.durations.push(node.buffer?.duration);return start(...args);};return node;}};
 });
 let pending=null,fail=false;const activity={id:999,title:'Hoạt động thử âm thanh',label:'POTENTIAL_DRL',status:'NONE',done:false};
 await page.route('https://accounts.google.com/**',r=>r.fulfill({body:''}));
 await page.route('**/api/v1/**',async r=>{const path=new URL(r.request().url()).pathname.split('/api/v1/')[1];
  if(r.request().method()!=='GET'){
   if(path==='activities/999')return new Promise(resolve=>{pending=async()=>{if(!fail)activity.done=r.request().postDataJSON().done;await r.fulfill({status:fail?500:200,json:fail?{detail:'Fixture failure'}:{ok:true}});pending=null;resolve();};});
   return r.fulfill({status:403,json:{detail:'Blocked'}});
  }
  const data=path==='auth/me'?{user:{id:901,username:'fixture'}}:path==='auth/config'?{google_ready:false}:path==='activities'?{items:[activity],total:1}:path==='dashboard'?{profile:{},stats:{n_activities:1},progress_rows:[],totals:{}}:{};
  return r.fulfill({json:data});
 });
 const counts=()=>page.evaluate(()=>({osc:audioLog.osc,noise:audioLog.noise,contexts:audioLog.contexts.length}));
 const settle=()=>page.waitForTimeout(100);
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(page);await page.locator('.hero-greeting').waitFor();
 assert.equal((await counts()).contexts,0,'no autoplay');
 // Skip intro without touching its independent audio switch.
 if(await page.getByRole('button',{name:'Bỏ qua hiệu ứng bong bóng',exact:true}).count())await page.getByRole('button',{name:'Bỏ qua hiệu ứng bong bóng',exact:true}).click();
 await page.locator('[data-nav-id="warehouse"]').click();await settle();let before=await counts();assert.equal(before.noise,1,'one soft rendered navigation cue');assert.equal(before.osc,0,'no electronic oscillator ticks');
 const button=page.locator('.activity-mark-done');await button.waitFor();
 await button.click();await page.waitForFunction(()=>document.querySelector('.activity-mark-done')?.disabled);assert.deepEqual(await counts(),before,'pending save has no click or water sound');assert.ok(pending);await pending();
 await page.waitForFunction(()=>document.querySelector('.activity-mark-done')?.getAttribute('aria-pressed')==='true');await settle();let after=await counts();assert.equal(after.noise-before.noise,1);assert.equal(after.osc-before.osc,0);assert.equal(await page.evaluate(()=>audioLog.durations.at(-1)),.46,'entry water cue');
 assert.equal(await page.locator('.activity-participation-wave').count(),1,'cue accompanies wave');
 await page.waitForTimeout(400);before=await counts();await button.click();await settle();await pending();await settle();after=await counts();assert.equal(after.noise-before.noise,1);assert.equal(after.osc-before.osc,0);assert.equal(await page.evaluate(()=>audioLog.durations.at(-1)),.38,'gentler leaving cue');
 await page.waitForTimeout(400);fail=true;before=await counts();await button.click();await settle();await pending();await settle();assert.deepEqual(await counts(),before,'failed save remains silent');fail=false;
 // Synthetic click must neither unlock audio nor play a cue.
 before=await counts();await page.locator('[data-nav-id="settings"]').evaluate(e=>e.click());await settle();assert.deepEqual(await counts(),before);
 const sound=page.getByRole('switch',{name:'Âm thanh thao tác',exact:true});await sound.click();await settle();assert.equal(await sound.getAttribute('aria-checked'),'false');assert.ok(await page.evaluate(()=>audioLog.contexts.every(c=>c.state==='closed')));
 await page.getByRole('switch',{name:'Chuyển động mượt',exact:true}).click();assert.equal(await sound.getAttribute('aria-checked'),'false','motion toggle preserves sound preference');
 before=await counts();await page.locator('[data-nav-id="warehouse"]').click();await settle();assert.deepEqual(await counts(),before,'muted navigation');
 await page.locator('[data-nav-id="settings"]').click();await sound.click();await page.waitForTimeout(100);await page.locator('[data-nav-id="warehouse"]').focus();await page.keyboard.press('Enter');await settle();assert.equal((await counts()).noise-before.noise,1,'keyboard nav cue');
 // Reduced motion disables only movement, not the independently enabled sound.
 await page.emulateMedia({reducedMotion:'reduce'});before=await counts();await button.click();await settle();await pending();await settle();assert.equal((await counts()).noise-before.noise,1);assert.equal(await page.locator('.activity-participation-wave').count(),0);
 // A hidden tab closes audio and cancels an in-flight water cue, even after return.
 before=await counts();await button.click();await settle();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 assert.ok(await page.evaluate(()=>audioLog.contexts.every(c=>c.state==='closed')));await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await pending();await settle();assert.deepEqual(await counts(),before);
 // Muting while POST is in flight cancels its delayed cue permanently.
 await button.click();await settle();before=await counts();await page.evaluate(()=>{const s=JSON.parse(localStorage.drl_settings);s.uiSound=false;localStorage.drl_settings=JSON.stringify(s);dispatchEvent(new Event('settings:changed'));});await pending();await settle();assert.deepEqual(await counts(),before);
 await page.reload({waitUntil:'networkidle'});await enterWorkspace(page);await page.locator('[data-nav-id="settings"]').click();assert.equal(await sound.getAttribute('aria-checked'),'false','mute survives reload');assert.equal((await counts()).contexts,0);
 // Render real waveforms offline: bounded, quiet, nonempty and finite tails.
 const source=fs.readFileSync(require('node:path').join(__dirname,'../frontend/src/services/uiSound.js'),'utf8');
 const levels=await page.evaluate(async source=>{const module=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));const results={};for(const kind of Object.keys(module.LIQUID_CUES)){const c=new OfflineAudioContext(1,24000,48000),m=c.createGain();m.gain.value=.12;m.connect(c.destination);module.synthesizeUiSound(c,m,kind);const data=(await c.startRendering()).getChannelData(0);results[kind]={peak:Math.max(...data.map(Math.abs)),tail:Math.max(...data.slice(-480).map(Math.abs))};}return results;},source);
 for(const [kind,level] of Object.entries(levels)){assert.ok(level.peak>.001&&level.peak<.06,`${kind}: ${JSON.stringify(level)}`);assert.equal(level.tail,0);}
 // Engines without Web Audio (or with audio setup rejected) still navigate.
 for(const broken of ['missing','rejected']){
  const fallback=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  await fallback.addInitScript(mode=>{localStorage.setItem('drl_settings',JSON.stringify({uiSound:true}));window.AudioContext=mode==='missing'?undefined:class{constructor(){throw new Error('Fixture audio rejected');}};window.webkitAudioContext=undefined;},broken);
  fallback.on('pageerror',e=>errors.push(e.message));await fallback.route('**/api/v1/**',r=>r.fulfill({json:new URL(r.request().url()).pathname.endsWith('/auth/me')?{user:{id:901,username:'fixture'}}:{}}));
  await fallback.goto(process.env.BASE_URL||'http://127.0.0.1:20241',{waitUntil:'networkidle'});await enterWorkspace(fallback);await fallback.locator('[data-nav-id="settings"]').click();await fallback.getByRole('switch',{name:'Âm thanh thao tác',exact:true}).waitFor();await fallback.close();
 }
 assert.deepEqual(errors,[]);console.log('PASS UI sound: gesture-only, keyboard, success/failure, water/wave, muted pending save, persistent mute, motion independence, quiet offline waveforms',levels);
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
