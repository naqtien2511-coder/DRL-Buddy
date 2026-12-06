import {useCallback,useEffect,useRef,useState} from 'react';

const IDS=['account-profile','account-sync','account-goal','account-login'];
const motionAllowed=()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false;try{return JSON.parse(localStorage.getItem('drl_settings')||'{}').pageAnim!==false;}catch{return true;}};

/** Navigation belongs to the hero steps, not a duplicated toolbar. Native links
 * remain usable, with focus/scrollspy and cancellation for smooth navigation. */
export default function useAccountNavigation(){
 const [active,setActive]=useState('account-profile');
 const pending=useRef(null),intent=useRef(null),timer=useRef(null),schedule=useRef(()=>{});
 const navigate=useCallback((id,event)=>{
  if(!IDS.includes(id)||event&&(event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey))return false;
  const section=document.getElementById(id);if(!section)return false;
  event?.preventDefault();clearTimeout(timer.current);intent.current={id,y:null};setActive(id);
  if(location.hash!==`#${id}`)history.pushState(null,'',`#${id}`);
  const smooth=motionAllowed();pending.current=smooth?id:null;
  const focus=id==='account-goal'?section.querySelector('.profile-goal-input')||section:section;
  if(focus.closest('[inert]'))document.getElementById('account-profile')?.focus({preventScroll:true});else focus.focus({preventScroll:true});
  section.scrollIntoView({behavior:smooth?'smooth':'instant',block:'start'});
  timer.current=setTimeout(()=>{pending.current=null;if(intent.current)intent.current.y=scrollY;schedule.current();},200);
  return true;
 },[]);
 useEffect(()=>{
  let frame=0,alive=true;const media=matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>{
   frame=0;if(!alive)return;
   if(pending.current){setActive(pending.current);return;}
   if(intent.current&&(intent.current.y===null||Math.abs(scrollY-intent.current.y)<2)){intent.current.y=scrollY;setActive(intent.current.id);return;}
   const [profile,sync,goal,login]=IDS.map(id=>document.getElementById(id)?.getBoundingClientRect());if(!profile||!sync||!login)return;
   const line=Math.min(160,innerHeight*.25);intent.current=null;
   if(login.top<=line){setActive('account-login');return;}
   if(profile.top>line){setActive('account-profile');return;}
   const beside=Math.abs(profile.top-sync.top)<3;
   if(!beside&&sync.top<=line){setActive('account-sync');return;}
   if(goal?.top<=line){setActive(previous=>beside&&previous==='account-sync'?previous:'account-goal');return;}
   setActive(previous=>beside&&previous==='account-sync'?previous:'account-profile');
  };
  const request=()=>{if(alive&&!frame)frame=requestAnimationFrame(update);};schedule.current=request;
  const finish=()=>{clearTimeout(timer.current);pending.current=null;if(intent.current)intent.current.y=scrollY;request();};
  const scrolling=()=>{if(pending.current){clearTimeout(timer.current);timer.current=setTimeout(finish,160);}request();};
  const stop=()=>{if(pending.current)window.scrollTo({top:scrollY,behavior:'instant'});finish();};
  const interrupt=e=>{if(e.type!=='keydown'||['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))stop();};
  const preference=()=>{if(pending.current&&!motionAllowed()){document.getElementById(pending.current)?.scrollIntoView({behavior:'instant',block:'start'});finish();}};
  const hash=()=>{const id=location.hash.slice(1);if(IDS.includes(id))navigate(id);};
  const observer=new ResizeObserver(request);for(const id of ['account-profile','account-sync','account-login']){const node=document.getElementById(id);if(node)observer.observe(node);}
  request();window.addEventListener('scroll',scrolling,{passive:true});window.addEventListener('resize',request);window.addEventListener('wheel',interrupt,{passive:true});window.addEventListener('touchstart',interrupt,{passive:true});window.addEventListener('keydown',interrupt);window.addEventListener('hashchange',hash);window.addEventListener('popstate',hash);window.addEventListener('settings:changed',preference);media.addEventListener('change',preference);
  return()=>{alive=false;if(pending.current)window.scrollTo({top:scrollY,behavior:'instant'});pending.current=null;clearTimeout(timer.current);cancelAnimationFrame(frame);observer.disconnect();schedule.current=()=>{};window.removeEventListener('scroll',scrolling);window.removeEventListener('resize',request);window.removeEventListener('wheel',interrupt);window.removeEventListener('touchstart',interrupt);window.removeEventListener('keydown',interrupt);window.removeEventListener('hashchange',hash);window.removeEventListener('popstate',hash);window.removeEventListener('settings:changed',preference);media.removeEventListener('change',preference);};
 },[navigate]);
 return {active,navigate};
}
