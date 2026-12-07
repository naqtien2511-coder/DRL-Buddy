import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Native keyboard-accessible details with interruptible open AND close motion. */
export default function AnimatedDisclosure({summary,children,className='',forceOpen=false,...props}) {
  const ref=useRef(null),animation=useRef(null),target=useRef(forceOpen);
  const [expanded,setExpanded]=useState(forceOpen);
  useEffect(()=>{animation.current?.cancel();target.current=forceOpen;setExpanded(forceOpen);if(ref.current)ref.current.open=forceOpen;},[forceOpen]);
  useEffect(()=>()=>animation.current?.cancel(),[]);
  const toggle=event=>{
    const el=ref.current;
    if(event.target.closest('summary')?.parentElement!==el)return;
    event.preventDefault();
    const from=el.getBoundingClientRect().height;
    animation.current?.cancel();
    const opening=!target.current;target.current=opening;setExpanded(opening);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]');
    if(reduce||!el.animate){el.open=opening;return;}
    el.open=true;
    const to=opening?el.getBoundingClientRect().height:el.querySelector(':scope > summary').getBoundingClientRect().height+2;
    const active=el.animate([{height:`${from}px`},{height:`${to}px`}],{duration:300,easing:'cubic-bezier(.22,.8,.25,1)'});
    animation.current=active;
    active.onfinish=()=>{if(animation.current!==active)return;el.open=opening;animation.current=null;};
  };
  return <details {...props} ref={ref} className={`animated-disclosure ${className}`} data-expanded={expanded} onClick={toggle}>
    <summary aria-expanded={expanded}>{summary}<ChevronDown className="disclosure-chevron" size={16} aria-hidden="true"/></summary>
    <div className="disclosure-body">{children}</div>
  </details>;
}
