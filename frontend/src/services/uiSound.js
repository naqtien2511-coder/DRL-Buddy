/** Quiet original UI foley, synthesized locally. No media downloads or autoplay. */
let context=null,master=null,generation=0,lastTap=-Infinity;
const voices=[];
export function uiSoundEnabled(){try{return JSON.parse(localStorage.getItem('drl_settings')||'{}').uiSound!==false;}catch{return true;}}

/** Shared renderer also works in OfflineAudioContext for waveform regression. */
export function synthesizeUiSound(ctx,output,kind='tap'){
 const nodes=[],sources=[];const now=ctx.currentTime;
 const tone=(pitch,offset,duration,peak)=>{
  const oscillator=ctx.createOscillator(),gain=ctx.createGain(),start=now+offset;
  oscillator.type='sine';oscillator.frequency.setValueAtTime(pitch,start);oscillator.frequency.exponentialRampToValueAtTime(pitch*(kind.startsWith('water')?.38:.72),start+duration);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(peak,start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  oscillator.connect(gain);gain.connect(output);oscillator.start(start);oscillator.stop(start+duration+.01);nodes.push(oscillator,gain);sources.push(oscillator);
 };
 if(kind==='water'||kind==='water-out'){
  const leaving=kind==='water-out',duration=.24;
  const noise=ctx.createBufferSource(),buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.6;
  noise.buffer=buffer;const filter=ctx.createBiquadFilter(),gain=ctx.createGain();filter.type='bandpass';filter.frequency.value=leaving?750:1150;filter.Q.value=.65;
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(leaving?.065:.11,now+.022);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  noise.connect(filter);filter.connect(gain);gain.connect(output);noise.start(now);noise.stop(now+duration);nodes.push(noise,filter,gain);sources.push(noise);
  tone(leaving?430:610,0,.14,leaving?.10:.17);tone(leaving?330:850,.075,.13,.12);if(!leaving)tone(520,.16,.15,.10);
 }else if(kind==='nav'){
  tone(560,0,.075,.15);tone(810,.018,.055,.065);
 }else tone(680,0,.055,.10);
 let remaining=sources.length,disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;for(const source of sources){source.onended=null;try{source.stop();}catch{/* Already ended. */}}for(const node of nodes)try{node.disconnect();}catch{/* Optional cleanup. */}};
 return {sources,dispose,whenEnded(callback){for(const source of sources)source.onended=()=>{if(--remaining===0){dispose();callback?.();}};}};
}
export function stopUiAudio(){
 generation++;for(const voice of voices.splice(0))voice.dispose();const old=context;context=null;master=null;lastTap=-Infinity;
 if(old&&old.state!=='closed')try{old.close()?.catch(()=>{});}catch{/* Audio is never required. */}
}
export async function primeUiAudio(){
 if(document.hidden||!uiSoundEnabled())return false;
 try{
  if(!context||context.state==='closed'){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
   context=new Audio();master=context.createGain();master.gain.value=.12;master.connect(context.destination);
  }
  const current=context;if(current.state!=='running')await current.resume();
  return current===context&&current.state==='running'&&!document.hidden&&uiSoundEnabled();
 }catch{return false;}
}
export async function playUiSound(kind='tap',{gesture=false}={}){
 if(document.hidden||!uiSoundEnabled())return false;
 if(kind==='tap'||kind==='nav'){const now=performance.now();if(now-lastTap<65)return false;lastTap=now;}
 // Only a trusted click handler passes gesture=true. Async success may reuse an
 // already-unlocked context, but cannot create one or revive a hidden tab.
 if(gesture){if(!await primeUiAudio())return false;}
 if(!context||context.state!=='running'||!master||document.hidden||!uiSoundEnabled())return false;
 try{
  while(voices.length>=3)voices.shift().dispose();
  const voice=synthesizeUiSound(context,master,kind);voices.push(voice);voice.whenEnded(()=>{const index=voices.indexOf(voice);if(index>=0)voices.splice(index,1);});return true;
 }catch{return false;}
}
/** Capture at the original gesture, play only after a successful commit. A mute,
 * hidden tab, or audio teardown invalidates the pending cue permanently. */
export function captureUiSound(kind){const owner=context,ticket=generation;return()=>{if(owner&&owner===context&&ticket===generation)void playUiSound(kind);};}
