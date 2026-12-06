import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Check, AlertTriangle, Info, X, ArrowRight } from "lucide-react";

import { friendlyError } from "../services/friendlyError.mjs";

const ToastCtx = createContext(() => {});
const TYPES = { ok: { Icon: Check, label: 'Thành công', duration: 2500 }, err: { Icon: AlertTriangle, label: 'Sóng nhắc nhẹ nè', duration: 2500 }, info: { Icon: Info, label: 'Thông tin', duration: 2500 } };
const motionAllowed = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.querySelector('[data-buddy-motion="off"]');

function ToastItem({item,onRemove,onClosing}) {
  const {Icon,label,duration:normalDuration}=TYPES[item.type];
  const duration=normalDuration;
  const root=useRef(null),alive=useRef(true),closing=useRef(false),animation=useRef(null),paused=useRef(false),busyRef=useRef(false);
  const opener=useRef(document.activeElement),[busy,setBusy]=useState(false),[actionError,setActionError]=useState(''),[attempt,setAttempt]=useState(0),[remaining,setRemaining]=useState(duration);
  const finish=useCallback(()=>{
    if(!alive.current)return;
    const restore=root.current?.contains(document.activeElement),target=opener.current;
    onRemove(item.id);
    if(restore)requestAnimationFrame(()=>{if(target?.isConnected&&target!==document.body)target.focus({preventScroll:true});});
  },[item.id,onRemove]);
  const dismiss=useCallback(()=>{
    if(closing.current||busyRef.current)return;
    closing.current=true;onClosing(item.id);
    const node=root.current;
    if(!node||!motionAllowed()||!node.animate){finish();return;}
    node.dataset.state='closing';
    animation.current=node.animate([{height:`${node.getBoundingClientRect().height}px`,opacity:1,transform:'none'},{height:'0px',paddingBottom:0,opacity:0,transform:'translateY(-6px) scale(0.98)'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
    animation.current.finished.then(finish).catch(()=>{});
  },[finish,item.id,onClosing]);
  const dismissLatest=useRef(dismiss);dismissLatest.current=dismiss;
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;animation.current?.cancel();};},[]);
  useEffect(()=>{
    let left=duration,previous=performance.now(),timer;
    setRemaining(left);
    const visible=()=>{previous=performance.now();};
    const tick=()=>{
      if(closing.current)return;
      const now=performance.now();
      if(!paused.current&&!busyRef.current&&!document.hidden)left=Math.max(0,left-(now-previous));
      previous=now;setRemaining(left);
      if(left===0){dismissLatest.current();return;}
      timer=setTimeout(tick,Math.min(50,left));
    };
    timer=setTimeout(tick,50);document.addEventListener('visibilitychange',visible);
    return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',visible);};
  },[duration,item.version,attempt]);
  const syncPause=()=>{const node=root.current;paused.current=!!node&&(node.matches(':hover')||node.contains(document.activeElement));};
  const act=async()=>{
    if(busyRef.current||closing.current)return;
    busyRef.current=true;setBusy(true);setActionError('');
    try{await item.action.onClick();busyRef.current=false;if(alive.current)dismissLatest.current();}
    catch(error){if(alive.current){setActionError(friendlyError(error));setAttempt(n=>n+1);}}
    finally{busyRef.current=false;if(alive.current)setBusy(false);}
  };
  return <div ref={root} className="buddy-toast-slot" data-state={item.closing?'closing':'open'} onPointerEnter={syncPause} onPointerLeave={syncPause} onFocusCapture={syncPause} onBlurCapture={()=>requestAnimationFrame(syncPause)}>
    <div className={`buddy-toast toast-${item.type}`} data-toast-type={item.type} role={item.type==='err'?'alert':'status'} aria-atomic="true" aria-busy={busy}>
      <span className="buddy-toast-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.9}/></span>
      <div className="buddy-toast-copy"><div className="buddy-toast-heading">{label}{item.repeats>1&&<span className="buddy-toast-repeat" aria-label={`${item.repeats} thông báo giống nhau`}>×{item.repeats}</span>}</div><p className="buddy-toast-message">{item.msg}</p>
        {item.action&&<button type="button" className="buddy-toast-action" onClick={act} disabled={busy}>{busy?'Đang thực hiện…':item.action.label}<ArrowRight size={14} aria-hidden="true"/></button>}
        {actionError&&<p className="buddy-toast-action-error" role="alert">{actionError}</p>}
      </div>
      <button type="button" className="buddy-toast-close" onClick={dismiss} disabled={busy} aria-label="Đóng thông báo"><X size={17} aria-hidden="true"/></button>
      <span className="buddy-toast-timer" aria-hidden="true"><i style={{transform:`scaleX(${Math.max(0,remaining/duration)})`}}/></span>
    </div>
  </div>;
}

/** Shared by every toast caller; public toast(message,type,action) API unchanged. */
export function ToastProvider({ children }) {
  const [toasts,setToasts]=useState([]),seq=useRef(0);
  const toast=useCallback((msg,type='ok',action=null)=>{
    if(typeof msg==='string'&&!msg.trim())return;
    const tone=Object.hasOwn(TYPES,type)?type:'info';
    const text=tone==='err'?friendlyError(msg):String(msg??'').trim();if(!text)return;
    const validAction=action&&typeof action.onClick==='function'?action:null;
    const id=++seq.current;
    setToasts(current=>{
      const duplicate=!validAction&&current.find(t=>!t.closing&&!t.action&&t.msg===text&&t.type===tone);
      if(duplicate)return current.map(t=>t.id===duplicate.id?{...t,version:t.version+1,repeats:t.repeats+1}:t);
      return [...current,{id,msg:text,type:tone,action:validAction,version:0,repeats:1}];
    });
  },[]);
  const remove=useCallback(id=>setToasts(current=>current.filter(t=>t.id!==id)),[]);
  const markClosing=useCallback(id=>setToasts(current=>current.map(t=>t.id===id?{...t,closing:true}:t)),[]);
  return <ToastCtx.Provider value={toast}>{children}<section className="buddy-toast-region" aria-label="Thông báo">{toasts.slice(0,3).map(item=><ToastItem key={item.id} item={item} onRemove={remove} onClosing={markClosing}/>)}</section></ToastCtx.Provider>;
}
export const useToast=()=>useContext(ToastCtx);
