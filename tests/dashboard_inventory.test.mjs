import test from 'node:test';
import assert from 'node:assert/strict';
import {withCommittedInventory} from '../frontend/src/components/dashboardInventory.mjs';

test('committed inventory, not saved deltas, wins the triggering stale response',()=>{
 const stale={stats:{n_posts:0,n_activities:0,n_completed:2},totals:{min:4}};
 const merged=withCommittedInventory(stale,{n_posts:24,n_activities:5});
 assert.deepEqual(merged.stats,{n_posts:24,n_activities:5,n_completed:2});
 assert.equal(merged.totals,stale.totals);assert.equal(stale.stats.n_posts,0);
});
test('a later ordinary refresh may decrease totals after real deletions',()=>{
 const fresh={stats:{n_posts:3,n_activities:0}};
 assert.equal(withCommittedInventory(fresh,undefined),fresh);
 assert.equal(withCommittedInventory(fresh,{n_activities:0}).stats.n_activities,0);
});
test('no coercion, negative, fractional, unsafe or unrelated injected fields',()=>{
 const data={stats:{n_posts:3,n_activities:1}};
 assert.deepEqual(withCommittedInventory(data,{n_posts:'24',n_activities:-1,n_verified:1.5,n_criteria:NaN,n_schedule:Infinity,n_test:Number.MAX_SAFE_INTEGER+1,profile:99}).stats,data.stats);
 assert.equal(withCommittedInventory(null,{n_posts:24}),null);
});
