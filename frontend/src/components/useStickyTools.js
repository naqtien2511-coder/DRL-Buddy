import {useLayoutEffect,useRef} from 'react';

/** Keep native scroll/focus targets below the actual (possibly wrapped) tools. */
export default function useStickyTools(){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const node=ref.current,host=node?.parentElement;if(!node||!host)return;
  const measure=()=>host.style.setProperty('--sticky-tools-clearance',`${Math.ceil(node.getBoundingClientRect().height)+32}px`);
  measure();const observer=new ResizeObserver(measure);observer.observe(node);
  return()=>{observer.disconnect();host.style.removeProperty('--sticky-tools-clearance');};
 });
 return ref;
}
