import {useEffect, useSyncExternalStore} from 'react';
import {api} from '../services/api.js';
import {createAutoCollection} from '../services/autoCollection.mjs';

let storage;
try { storage=window.sessionStorage; } catch { /* Server cooldown still protects private browsing. */ }
const collection=createAutoCollection({api,storage,changed:()=>window.dispatchEvent(new Event('activities:changed'))});

export default function useAutoCollection(){
  const state=useSyncExternalStore(collection.subscribe,collection.getSnapshot);
  useEffect(()=>{collection.ensure();},[]);
  return {...state,retry:collection.retry,dismiss:collection.dismiss};
}
