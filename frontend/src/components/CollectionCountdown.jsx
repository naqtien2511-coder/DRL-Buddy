import {useEffect,useRef,useState} from 'react';

const DURATION=5500;
export const collectionMotionAllowed=()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]'))return false;
 try{return JSON.parse(localStorage.getItem('drl_settings')||'{}').pageAnim!==false;}catch{return true;}
};

/** The visible line runs on the compositor; React updates only accessible time. */
export default function CollectionCountdown({paused,jobId,onExpire}){
 const fill=useRef(null),control=useRef(null),pausedRef=useRef(paused),expire=useRef(onExpire);
 const [remaining,setRemaining]=useState(DURATION);
 pausedRef.current=paused;expire.current=onExpire;
 useEffect(()=>{
  let left=DURATION,previous=performance.now(),timer,animation,frame,stopped=false;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{
   if(!collectionMotionAllowed()) {animation?.cancel();animation=null;return;}
   if(!animation&&fill.current?.animate){
    animation=fill.current.animate([{transform:`scaleX(${1-left/DURATION})`},{transform:'scaleX(1)'}],{duration:Math.max(1,left),easing:'linear',fill:'forwards'});
   }
   if(pausedRef.current||document.hidden)animation?.pause();else animation?.play();
  };
  const visibility=()=>{previous=performance.now();sync();};
  const settings=()=>{sync();cancelAnimationFrame(frame);frame=requestAnimationFrame(sync);};
  control.current=sync;setRemaining(left);sync();
  const tick=()=>{
   if(stopped)return;
   const now=performance.now();
   if(!pausedRef.current&&!document.hidden)left=Math.max(0,left-(now-previous));
   previous=now;setRemaining(left);
   if(left===0){expire.current();return;}
   timer=setTimeout(tick,Math.min(50,left));
  };
  timer=setTimeout(tick,50);
  document.addEventListener('visibilitychange',visibility);media.addEventListener('change',sync);window.addEventListener('settings:changed',settings);window.addEventListener('storage',settings);
  return()=>{stopped=true;clearTimeout(timer);cancelAnimationFrame(frame);animation?.cancel();control.current=null;document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',sync);window.removeEventListener('settings:changed',settings);window.removeEventListener('storage',settings);};
 },[jobId]);
 useEffect(()=>{control.current?.();},[paused]);
 return <div className="collection-dismiss-track" role="progressbar" aria-label="Thời gian hiển thị thông báo hoàn tất" aria-valuemin={0} aria-valuemax={DURATION} aria-valuenow={Math.round(DURATION-remaining)} aria-valuetext={paused?'Đang tạm dừng khi tương tác':`Còn ${Math.ceil(remaining/1000)} giây trước khi tự ẩn`}><span ref={fill} style={{transform:`scaleX(${1-remaining/DURATION})`}}/></div>;
}
