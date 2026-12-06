import {useEffect,useRef} from 'react';

// An occasional greeting, not a carousel, reload or remount of page content.
export const HERO_REPLAY_INTERVAL=90_000;

export default function useDashboardHeroMotion(){
 const root=useRef(null);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let alive=true,timer=null,frame=null,started=false,cycles=0,animations=[];
  const rect=node.getBoundingClientRect();let visible=rect.bottom>0&&rect.top<innerHeight;
  const allowed=()=>{
   let enabled=true;try{enabled=JSON.parse(localStorage.getItem('drl_settings')||'{}').pageAnim!==false;}catch{/* Default on. */}
   return visible&&!document.hidden&&!media.matches&&enabled&&!document.querySelector('[data-buddy-motion="off"]');
  };
  const stop=()=>{clearTimeout(timer);timer=null;animations.forEach(a=>a.cancel());animations=[];node.dataset.heroMotion='off';};
  const play=initial=>{
   animations.forEach(a=>a.cancel());animations=[];
   const animate=(selector,frames,duration,delay=0)=>{const animation=node.querySelector(selector)?.animate?.(frames,{duration,delay,easing:'cubic-bezier(.2,.75,.25,1)',id:'dashboard-hero-greeting'});if(animation)animations.push(animation);};
   animate('.hero-copy',[{opacity:initial ? .7 : .9,transform:`translateY(${initial?9:4}px)`},{opacity:1,transform:'translateY(0)'}],480);
   animate('.interactive-buddy',[{opacity:initial ? .2 : 1,transform:`translateY(${initial?95:25}px) rotate(5deg)`},{opacity:1,transform:'translateY(-5px) rotate(-2deg)',offset:.7},{opacity:1,transform:'translateY(0) rotate(0deg)'}],760,initial?80:0);
   if(initial)animate('.banner-sea',[{opacity:.05,transform:'translateY(25px)'},{opacity:getComputedStyle(node.querySelector('.banner-sea')).opacity,transform:'translateY(0)'}],650);
   node.dataset.heroCycle=String(++cycles);
  };
  const arm=()=>{if(!alive||timer!==null)return;timer=setTimeout(()=>{
   timer=null;if(!allowed()){sync();return;}
   // Never interrupt reading with a pointer over the banner, keyboard focus or
   // an ongoing mascot interaction. Try again after another full quiet interval.
   if(!node.matches(':hover,:focus-within')&&node.querySelector('.interactive-buddy')?.dataset.speaking!=='true')play(false);
   arm();
  },HERO_REPLAY_INTERVAL);};
  const sync=()=>{
   if(!alive)return;
   if(!allowed()){stop();return;}
   node.dataset.heroMotion='on';if(!started){play(true);started=true;}arm();
  };
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting||false;sync();},{threshold:.2}):null;
  observer?.observe(node);
  const fallbackVisibility=()=>{const box=node.getBoundingClientRect();visible=box.top<innerHeight&&box.bottom>0;sync();};
  const settings=()=>{sync();cancelAnimationFrame(frame);frame=requestAnimationFrame(sync);};
  sync();media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('settings:changed',settings);window.addEventListener('storage',settings);
  if(!observer){window.addEventListener('scroll',fallbackVisibility,{passive:true});window.addEventListener('resize',fallbackVisibility);}
  return()=>{alive=false;observer?.disconnect();stop();cancelAnimationFrame(frame);media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);window.removeEventListener('settings:changed',settings);window.removeEventListener('storage',settings);window.removeEventListener('scroll',fallbackVisibility);window.removeEventListener('resize',fallbackVisibility);};
 },[]);
 return root;
}
