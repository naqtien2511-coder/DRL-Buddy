import {useLayoutEffect,useEffect,useRef,useState} from 'react';
import {collectionMotionAllowed} from './CollectionCountdown.jsx';

/** Animate the empty layout slot, never squeeze or scale its readable content. */
export default function AnimatedCollapse({collapsed,children}){
 const root=useRef(null),content=useRef(null),animations=useRef([]),version=useRef(0),previous=useRef(collapsed),latest=useRef(collapsed);
 const [shown,setShown]=useState(!collapsed);latest.current=collapsed;
 const cancel=()=>{animations.current.forEach(a=>a.cancel());animations.current=[];};
 const settle=()=>{version.current++;cancel();if(root.current){root.current.hidden=latest.current;if(latest.current)root.current.setAttribute('inert','');else root.current.removeAttribute('inert');}setShown(!latest.current);};
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const preference=()=>{if(!collectionMotionAllowed())settle();};
  media.addEventListener('change',preference);window.addEventListener('settings:changed',preference);window.addEventListener('storage',preference);window.addEventListener('resize',settle);
  return()=>{version.current++;cancel();media.removeEventListener('change',preference);window.removeEventListener('settings:changed',preference);window.removeEventListener('storage',preference);window.removeEventListener('resize',settle);};
 },[]);
 useLayoutEffect(()=>{
  const node=root.current,body=content.current;if(!node||!body)return;
  if(previous.current===collapsed){node.hidden=collapsed;return;}
  previous.current=collapsed;
  const gap=parseFloat(getComputedStyle(node.parentElement).rowGap)||0;
  const start=node.hidden?0:node.getBoundingClientRect().height;
  const margin=node.hidden?-gap:parseFloat(getComputedStyle(node).marginBottom)||0;
  version.current++;const token=version.current;cancel();
  node.hidden=false;setShown(true);
  if(collapsed)node.setAttribute('inert','');else node.removeAttribute('inert');
  if(!collectionMotionAllowed()||!node.animate){settle();return;}
  const end=collapsed?0:node.scrollHeight;
  const slot=node.animate([{height:`${start}px`,marginBottom:`${margin}px`},{height:`${end}px`,marginBottom:`${collapsed?-gap:0}px`}],{duration:280,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
  const face=body.animate(collapsed?[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-5px)'}]:[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:collapsed?160:220,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
  slot.id='setup-collapse-slot';face.id='setup-collapse-face';
  animations.current=[slot,face];
  slot.finished.then(()=>{if(version.current===token)settle();}).catch(()=>{});
 },[collapsed]);
 return <div ref={root} className="setup-collapse-slot" hidden={!shown}><div ref={content}>{children}</div></div>;
}
