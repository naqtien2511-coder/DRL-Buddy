/** Quiet original UI foley, synthesized locally. No media downloads or autoplay. */
let context=null,master=null,generation=0,lastTap=-Infinity;
const voices=[];
export function uiSoundEnabled(){try{return JSON.parse(localStorage.getItem('drl_settings')||'{}').uiSound!==false;}catch{return true;}}

/** Liquid vocabulary: different gestures, not notification notes.
 * Each droplet is a very short, damped fluid resonance with a rounded attack,
 * a moving cavity pitch and low-passed turbulent water. No sustained UI beeps.
 * [duration, level, flow, drops: [offset, pitch, decay, strength, bend]] */
export const LIQUID_CUES = Object.freeze({
 tap:       [.105,.105,.05, [[0,380,.025,1,.20]]],
 nav:       [.145,.115,.08, [[0,430,.029,1,.24],[.038,640,.019,.34,.18]]],
 open:      [.235,.115,.16, [[0,340,.038,.85,.30],[.065,540,.032,.64,.22],[.118,720,.022,.32,.15]]],
 close:     [.185,.100,.12, [[0,580,.027,.65,-.22],[.052,330,.036,.9,-.18]]],
 'toggle-on':[.170,.110,.07, [[0,380,.027,.7,.24],[.045,680,.027,.8,.20]]],
 'toggle-off':[.160,.095,.08,[[0,590,.025,.55,-.20],[.043,300,.031,.9,-.16]]],
 select:    [.120,.095,.04, [[0,570,.023,1,.18]]],
 back:      [.180,.100,.12, [[0,490,.028,.6,-.14],[.048,340,.035,.85,-.22]]],
 next:      [.175,.100,.10, [[0,350,.028,.65,.15],[.052,520,.030,.8,.22]]],
 save:      [.220,.110,.14, [[0,310,.032,.8,.14],[.065,540,.035,.7,.20]]],
 send:      [.210,.105,.24, [[0,360,.030,.8,.30],[.045,740,.023,.42,.32]]],
 refresh:   [.260,.100,.20, [[0,410,.032,.7,.28],[.066,650,.022,.45,.18],[.128,390,.030,.65,-.18]]],
 delete:    [.180,.095,.12, [[0,330,.027,.7,-.30],[.045,220,.034,.6,-.22]]],
 water:     [.460,.150,.50, [[0,310,.048,.9,.24],[.066,480,.039,.7,.35],[.144,680,.027,.45,.22],[.225,420,.041,.55,.26]]],
 'water-out':[.380,.125,.40,[[0,550,.037,.7,-.20],[.077,370,.043,.8,-.22],[.157,250,.048,.65,-.28]]],
});

/** Shared renderer works in OfflineAudioContext for waveform regression. */
export function synthesizeUiSound(ctx,output,kind='tap',variant=0){
 const [duration,level,flow,drops]=LIQUID_CUES[kind]||LIQUID_CUES.tap;
 const sr=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(sr*duration),sr),data=buffer.getChannelData(0);
 // Stable micro-variation makes each control recognisable without random pitches
 // on repeat clicks. Small range keeps the whole app in one coherent family.
 let seed=((variant||1)*1664525+1013904223)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296*2-1;};
 const pitchScale=1+((variant%17)-8)*.006,phases=drops.map(()=>0);let low=0,soft=0,peak=0;
 for(let i=0;i<data.length;i++){
  const t=i/sr;let value=0;
  for(let j=0;j<drops.length;j++){
   const [offset,pitch,decay,strength,bend]=drops[j],age=t-offset;
   if(age<0)continue;
   phases[j]+=2*Math.PI*pitch*pitchScale*(1+bend*(1-Math.exp(-age/.018)))/sr;
   const envelope=(1-Math.exp(-age/.0035))*Math.exp(-age/decay);
   value+=strength*envelope*(Math.sin(phases[j])+.09*Math.sin(phases[j]*1.47));
  }
  // Soft aerated flow, not a harsh white-noise splash.
  low+=.055*(random()-low);soft+=.12*(low-soft);
  value+=soft*flow*3*Math.sin(Math.PI*Math.min(1,t/(duration*.92)))**2;
  const fade=Math.min(1,t/.004,Math.max(0,(duration-.012-t)/.032));
  data[i]=value*fade;peak=Math.max(peak,Math.abs(data[i]));
 }
 if(peak>0)for(let i=0;i<data.length;i++)data[i]=data[i]/peak*level;
 const source=ctx.createBufferSource();source.buffer=buffer;source.connect(output);source.start();
 let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;source.onended=null;try{source.stop();}catch{/* Ended. */}source.disconnect();};
 return {sources:[source],dispose,whenEnded(callback){source.onended=()=>{dispose();callback?.();};}};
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
export async function playUiSound(kind='tap',{gesture=false,variant=0}={}){
 if(document.hidden||!uiSoundEnabled())return false;
 if(gesture){const now=performance.now();if(now-lastTap<65)return false;lastTap=now;}
 // Only a trusted click handler passes gesture=true. Async success may reuse an
 // already-unlocked context, but cannot create one or revive a hidden tab.
 if(gesture){if(!await primeUiAudio())return false;}
 if(!context||context.state!=='running'||!master||document.hidden||!uiSoundEnabled())return false;
 try{
  while(voices.length>=3)voices.shift().dispose();
  const voice=synthesizeUiSound(context,master,kind,variant);voices.push(voice);voice.whenEnded(()=>{const index=voices.indexOf(voice);if(index>=0)voices.splice(index,1);});return true;
 }catch{return false;}
}
/** Capture at the original gesture, play only after a successful commit. A mute,
 * hidden tab, or audio teardown invalidates the pending cue permanently. */
export function captureUiSound(kind,variant=0){const owner=context,ticket=generation;return()=>{if(owner&&owner===context&&ticket===generation)void playUiSound(kind,{variant});};}
