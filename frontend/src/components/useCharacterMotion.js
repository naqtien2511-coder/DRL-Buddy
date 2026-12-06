import {useEffect,useRef,useState} from 'react';

/** Only featured portraits move. Tiny toolbar/option thumbnails stay static.
 * Offscreen, hidden-tab and reduced/settings-off portraits do no animation work. */
export default function useCharacterMotion(enabled){
 const root=useRef(null),[active,setActive]=useState(false);
 useEffect(()=>{
  if(!enabled){setActive(false);return;}
  let visible=false,frame;const media=matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{let allowed=true;try{allowed=JSON.parse(localStorage.getItem('drl_settings')||'{}').pageAnim!==false;}catch{/* default */}setActive(visible&&!document.hidden&&!media.matches&&allowed&&!document.querySelector('[data-buddy-motion="off"]'));};
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting||false;sync();},{threshold:.15}):null;
  if(observer&&root.current)observer.observe(root.current);else{visible=true;sync();}
  const settings=()=>{sync();cancelAnimationFrame(frame);frame=requestAnimationFrame(sync);};
  media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('settings:changed',settings);window.addEventListener('storage',settings);
  return()=>{observer?.disconnect();cancelAnimationFrame(frame);media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);window.removeEventListener('settings:changed',settings);window.removeEventListener('storage',settings);};
 },[enabled]);
 return {root,active};
}
