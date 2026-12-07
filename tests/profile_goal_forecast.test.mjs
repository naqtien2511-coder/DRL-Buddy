import test from 'node:test';
import assert from 'node:assert/strict';
import {profileGoalForecast} from '../frontend/src/components/profileGoalForecast.mjs';
const rules=[{code:'6.1',points:5},{code:'6.4',points:20,variants:[{value:'absent',points:20},{value:'report',points:10}]}];
const p={current_total_score:57,officer_role:'class_committee',officer_assessment:'completed_well',officer_score_status:'not_included',deduction_entries:[{code:'6.1',count:7}],deduction_score_status:'not_included'};
test('57+10−35=32 without changing base, inputs, or counting warehouse totals',()=>{const copy=structuredClone(p);assert.equal(profileGoalForecast(p,rules).score,32);assert.deepEqual(p,copy);});
test('included/unknown deductions never subtracted twice',()=>{for(const status of ['included','unknown'])assert.equal(profileGoalForecast({...p,deduction_score_status:status},rules).score,67);});
test('group4 headroom respected, no role-only bonus, no inferred zero',()=>{assert.equal(profileGoalForecast(p,rules,20).score,27);assert.equal(profileGoalForecast(p,rules,25).score,22);assert.equal(profileGoalForecast({...p,officer_assessment:'not_assessed'},rules).score,22);assert.equal(profileGoalForecast({...p,current_total_score:''},rules).score,null);});
test('variant report10 not20, cap100 and negative totals stay explicit',()=>{assert.equal(profileGoalForecast({...p,deduction_entries:[{code:'6.4',count:2,variant:'report'}]},rules).score,47);assert.equal(profileGoalForecast({...p,current_total_score:99,deduction_entries:[]},rules).score,100);assert.equal(profileGoalForecast({...p,current_total_score:5,officer_score_status:'included'},rules).score,-30);});
