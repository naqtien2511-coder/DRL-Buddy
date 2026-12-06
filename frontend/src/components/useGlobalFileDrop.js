import {useCallback,useEffect,useRef,useState} from 'react';

export function carriesFiles(event){
 const transfer=event.dataTransfer;
 return Array.from(transfer?.types||[]).includes('Files')||Array.from(transfer?.items||[]).some(item=>item.kind==='file')||Boolean(transfer?.files?.length);
}

/** Capture only owns cleanup. Bubbling owns the page-wide fallback import.
 * A nested dropzone may stop bubbling to process a file, but can NEVER prevent
 * the capture-phase reset. The visual layer doesn't intercept pointer events. */
export default function useGlobalFileDrop({enabled,onFiles}){
 const [dragging,setDragging]=useState(false);
 const callback=useRef(onFiles),depth=useRef(0),timer=useRef(null),suppressed=useRef(false);
 callback.current=onFiles;
 const reset=useCallback(()=>{depth.current=0;clearTimeout(timer.current);timer.current=null;setDragging(false);},[]);
 useEffect(()=>{
  suppressed.current=false;
  if(!enabled){reset();return;}
  const finish=()=>{suppressed.current=false;reset();};
  // External file drags may never emit dragend/keydown in this document.
  // Native dragover repeats while hovering; expire only a stale visual session.
  const heartbeat=()=>{clearTimeout(timer.current);timer.current=setTimeout(finish,1800);};
  const enter=event=>{if(!carriesFiles(event))return;event.preventDefault();depth.current++;heartbeat();if(!suppressed.current)setDragging(true);};
  const over=event=>{if(!carriesFiles(event))return;event.preventDefault();heartbeat();if(!suppressed.current)setDragging(true);};
  const leave=event=>{
   depth.current=Math.max(0,depth.current-1);
   const atWindowEdge=event.relatedTarget==null&&(event.target===document||event.target===document.documentElement||event.clientX<=0||event.clientY<=0||event.clientX>=innerWidth||event.clientY>=innerHeight);
   if(atWindowEdge||depth.current===0)finish();
  };
  const dropCapture=event=>{finish();if(carriesFiles(event))event.preventDefault();};
  const drop=event=>{
   if(!carriesFiles(event))return;
   event.preventDefault();
   const files=Array.from(event.dataTransfer?.files||[]);
   if(files.length)void callback.current?.(files);
  };
  const key=event=>{if(event.key==='Escape'&&(depth.current>0||timer.current!==null)){suppressed.current=true;setDragging(false);heartbeat();}};
  const visibility=()=>{if(document.hidden)finish();};
  window.addEventListener('dragenter',enter,true);window.addEventListener('dragover',over,true);window.addEventListener('dragleave',leave,true);
  window.addEventListener('drop',dropCapture,true);window.addEventListener('drop',drop);window.addEventListener('dragend',finish,true);
  window.addEventListener('keydown',key,true);window.addEventListener('blur',finish);window.addEventListener('pagehide',finish);document.addEventListener('visibilitychange',visibility);
  return()=>{
   window.removeEventListener('dragenter',enter,true);window.removeEventListener('dragover',over,true);window.removeEventListener('dragleave',leave,true);
   window.removeEventListener('drop',dropCapture,true);window.removeEventListener('drop',drop);window.removeEventListener('dragend',finish,true);
   window.removeEventListener('keydown',key,true);window.removeEventListener('blur',finish);window.removeEventListener('pagehide',finish);document.removeEventListener('visibilitychange',visibility);finish();
  };
 },[enabled,reset]);
 return dragging;
}
