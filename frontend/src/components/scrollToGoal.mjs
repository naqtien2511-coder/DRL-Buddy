/** Resolve only when the saved-score destination is visible and scrolling settles. */
export function scrollToGoal(element,{signal}={}){
 if(!element||signal?.aborted)return Promise.resolve(false);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]');
 element.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});
 return new Promise(resolve=>{
  let frame,done=false,last=window.scrollY,stable=0,start=performance.now();
  const finish=value=>{if(done)return;done=true;cancelAnimationFrame(frame);signal?.removeEventListener('abort',abort);resolve(value);};
  const abort=()=>finish(false);signal?.addEventListener('abort',abort,{once:true});
  const tick=now=>{
   if(signal?.aborted)return finish(false);
   const r=element.getBoundingClientRect(),visible=r.top>=72&&r.bottom<=innerHeight-24;
   stable=Math.abs(window.scrollY-last)<1?stable+1:0;last=window.scrollY;
   if(visible&&(reduced||stable>=5)&&now-start>=100){element.focus({preventScroll:true});return finish(true);}
   if(now-start>2200){element.scrollIntoView({block:'center',behavior:'instant'});element.focus({preventScroll:true});return finish(true);}
   frame=requestAnimationFrame(tick);
  };frame=requestAnimationFrame(tick);
 });
}
