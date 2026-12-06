import {useSyncExternalStore} from 'react';
import {syncImportState} from '../services/syncImport.js';
export default function useSyncBusy(){return useSyncExternalStore(syncImportState.subscribe,syncImportState.getSnapshot,()=>false);}
