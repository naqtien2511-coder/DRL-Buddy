import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAutoCollection} from '../frontend/src/services/autoCollection.mjs';

const job=(state='running')=>({id:'fixture',state,completed:state==='running'?0:1,total:1,n_records:2,sources:[],result:{saved:{n_activities:1}}});
function fixture({inventory=[],bootstrap={state:'running',job:job()},stored=null,pollResult=job('done')}={}){
 const calls=[],queue=[];let changed=0;
 const storage=new Map(stored?[['drl_crawl_job',stored]]:[]);
 const api={get:async path=>{calls.push(['GET',path]);return path.startsWith('/activities')?{items:inventory}:pollResult;},post:async path=>{calls.push(['POST',path]);return path.endsWith('bootstrap')?bootstrap:job();}};
 const store=createAutoCollection({api,storage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},changed:()=>changed++,schedule:fn=>(queue.push(fn),queue.length),cancel:()=>{}});
 return {store,calls,queue,storage,api,changed:()=>changed};
}

test('StrictMode/route remounts cause only one automatic start; complete refreshes inventory',async()=>{
 const f=fixture();await Promise.all([f.store.ensure(),f.store.ensure(),f.store.ensure()]);
 assert.equal(f.calls.filter(([m])=>m==='POST').length,1);
 assert.equal(f.store.getSnapshot().phase,'running');
 f.api.get=async path=>path.startsWith('/activities')?{items:[{id:1}]}:job('done');
 await f.queue.shift()();
 assert.equal(f.store.getSnapshot().phase,'done');assert.equal(f.store.getSnapshot().count,1);assert.equal(f.changed(),1);
 assert.equal(f.storage.has('drl_crawl_job'),false);
 await f.store.ensure();assert.equal(f.calls.filter(([m])=>m==='POST').length,1);
});

test('existing inventory never starts a job',async()=>{const f=fixture({inventory:[{id:1}]});await f.store.ensure();assert.equal(f.store.getSnapshot().phase,'idle');assert.ok(f.calls.every(([m])=>m==='GET'));});
test('server rechecks inventory race and cooldown never auto retries',async()=>{
 for(const bootstrap of [{state:'has_activities',activity_count:4},{state:'cooldown',retry_at:500}]){
  const f=fixture({bootstrap});await f.store.ensure();await f.store.ensure();assert.equal(f.calls.filter(([m])=>m==='POST').length,1);assert.equal(f.queue.length,0);
 }
});
test('reload resumes existing job with GET, zero results stay done without auto loop',async()=>{
 const f=fixture({stored:'fixture',pollResult:job('done')});await f.store.ensure();assert.equal(f.store.getSnapshot().count,0);assert.equal(f.store.getSnapshot().phase,'done');assert.ok(f.calls.every(([m])=>m==='GET'));await f.store.retry();assert.deepEqual(f.calls.at(-1),['POST','/crawler/jobs']);
});
test('progress connection failures are bounded and retry resumes same job, not POST',async()=>{
 const f=fixture();await f.store.ensure();f.api.get=async()=>{throw new Error('offline');};
 for(let i=0;i<5;i++)await f.queue.shift()();
 assert.equal(f.store.getSnapshot().phase,'paused');assert.equal(f.queue.length,0);
 f.api.get=async()=>job();await f.store.retry();assert.equal(f.store.getSnapshot().phase,'running');assert.equal(f.calls.filter(([m])=>m==='POST').length,1);
});
test('inventory failure is not mistaken for empty; completion read failure is not zero results',async()=>{
 const f=fixture();f.api.get=async()=>{throw new Error('offline');};await f.store.ensure();assert.equal(f.store.getSnapshot().phase,'error');assert.ok(f.calls.every(([m])=>m==='GET'));
 const g=fixture();await g.store.ensure();g.api.get=async path=>{if(path.startsWith('/activities'))throw new Error('offline');return job('done');};await g.queue.shift()();assert.equal(g.store.getSnapshot().count,null);assert.equal(g.store.getSnapshot().phase,'done');
});

test('lost session job after restart uses guarded bootstrap, never automatic manual start',async()=>{
 const f=fixture({stored:'old',bootstrap:{state:'cooldown',retry_at:100}});
 f.api.get=async path=>{if(path.startsWith('/crawler/jobs')){const error=new Error('gone');error.status=404;throw error;}return {items:[]};};
 await f.store.ensure();assert.equal(f.store.getSnapshot().phase,'cooldown');
 assert.equal(f.calls.some(([m,path])=>m==='POST'&&path==='/crawler/jobs'),false);
 assert.equal(f.storage.has('drl_crawl_job'),false);
});

test('source completion refreshes committed inventory exactly once per source advance',async()=>{
 const f=fixture();await f.store.ensure();
 let progress={...job(),total:6,completed:4,n_records:8,inventory:{n_posts:2,n_activities:1}};
 f.api.get=async()=>progress;
 await f.queue.shift()();assert.equal(f.changed(),1);
 await f.queue.shift()();assert.equal(f.changed(),1,'unchanged polling must not refetch full dashboard');
 progress={...progress,completed:5,inventory:{n_posts:3,n_activities:2}};
 await f.queue.shift()();assert.equal(f.changed(),2);
 assert.deepEqual(f.store.getSnapshot().job.inventory,{n_posts:3,n_activities:2});
});
