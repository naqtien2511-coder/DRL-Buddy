import test from 'node:test';
import assert from 'node:assert/strict';
import {forecastAllocation} from '../frontend/src/components/forecastAllocation.mjs';
test('criterion 5 remains allocated even if below the fold',()=>{
 const rows=Array.from({length:5},(_,i)=>({criterion_code:`TC_${i+1}`,n_activities:i===4?1:0}));
 assert.deepEqual(forecastAllocation(rows,1),{groups:[{code:'TC_5',count:1,index:4}],sum:1,consistent:true});
});
test('unknown rows aggregate their own counts without moving them into real criteria',()=>{
 const result=forecastAllocation([{criterion_code:'TC_1',n_activities:1},{criterion_code:'CHƯA_RÕ',n_activities:1},{criterion_code:'CHƯA_RÕ',n_activities:1}],3);
 assert.equal(result.sum,3);assert.equal(result.consistent,true);assert.equal(result.groups[1].count,2);
});
test('mismatched totals are flagged, never repaired; missing counts are unknown',()=>{
 assert.equal(forecastAllocation([{n_activities:0}],1).consistent,false);
 assert.equal(forecastAllocation([{}],1).consistent,null);
 assert.equal(forecastAllocation([],0).consistent,true);
});
