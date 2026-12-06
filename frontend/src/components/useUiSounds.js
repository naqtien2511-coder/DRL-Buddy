import {useEffect} from 'react';
import {playUiSound,primeUiAudio,stopUiAudio,uiSoundEnabled} from '../services/uiSound.js';

/** Single delegated listener, including native keyboard-activated clicks.
 * No hover, typing, programmatic .click(), background job or mount sounds. */
export default function useUiSounds(){
 useEffect(()=>{
  const click=event=>{
   if(!event.isTrusted||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||!(event.target instanceof Element))return;
   const target=event.target.closest('button,a[href],summary,[role="button"],[role="tab"],[role="switch"]');
   if(!target||target.closest('[inert],[data-ui-sound="off"],.bubble-entrance')||target.matches(':disabled,[aria-disabled="true"]')||!uiSoundEnabled())return;
   if(target.dataset.uiSound==='participation'){void primeUiAudio();return;}
   const nav=target.closest('.sidebar-shell,.mobile-navigation,.mobile-more-panel')||target.hasAttribute('data-mobile-menu');
   void playUiSound(nav?'nav':'tap',{gesture:true});
  };
  const settings=()=>{if(!uiSoundEnabled())stopUiAudio();};
  const visibility=()=>{if(document.hidden)stopUiAudio();};
  document.addEventListener('click',click,true);document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',stopUiAudio);window.addEventListener('settings:changed',settings);window.addEventListener('storage',settings);
  return()=>{document.removeEventListener('click',click,true);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',stopUiAudio);window.removeEventListener('settings:changed',settings);window.removeEventListener('storage',settings);stopUiAudio();};
 },[]);
}
