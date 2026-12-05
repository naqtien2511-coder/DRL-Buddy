import {useEffect, useSyncExternalStore} from 'react';
import {api} from '../services/api.js';
import {createAutoCollection} from '../services/autoCollection.mjs';

let storage;
try { storage=window.sessionStorage; } catch { /* Server cooldown still protects private browsing. */ }
const collection=createAutoCollection({api,storage,changed:job=>window.dispatchEvent(new CustomEvent('activities:changed',{detail:{inventory:job?.inventory}}))});

export default function useAutoCollection(enabled=true){
  const state=useSyncExternalStore(collection.subscribe,collection.getSnapshot);
  useEffect(()=>{if(enabled)collection.ensure();},[enabled]);
  return {...state,retry:collection.retry,dismiss:collection.dismiss};
}
