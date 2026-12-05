import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey,activityStreak,weeklyClasses,semesterGoal} from '../frontend/src/components/dashboardPulse.mjs';
const today='2026-11-30';
test('date keys reject impossible/missing dates and respect Vietnam timezone',()=>{
 assert.equal(dateKey('2026-02-30'),null);assert.equal(dateKey(''),null);assert.equal(dateKey('2026-11-30garbage'),null);assert.equal(dateKey('2026-11-30T25:00:00'),null);
 assert.equal(dateKey('2026-11-29T23:30:00Z'),'2026-11-30');
 assert.equal(dateKey('2026-11-29T08:00:00'),'2026-11-29');
});
test('streak uses consecutive actual activity days, deduplicates and permits yesterday',()=>{
 const rows=['2026-11-30','2026-11-30','2026-11-29','2026-11-28','2026-11-26'].map(start_time=>({start_time}));
 assert.equal(activityStreak(rows,today),3);
 assert.equal(activityStreak(rows.filter(x=>x.start_time!==today),today),2);
 assert.equal(activityStreak([{start_time:'2026-11-28'}],today),0);
 assert.equal(activityStreak([{start_time:'2026-12-01'}],today),0);
 assert.equal(activityStreak([],today),0);
 assert.equal(activityStreak(undefined,today),null);
 assert.equal(activityStreak([{start_time:null}],today),null);
});
test('weekly classes filter specific dates, expired repeat, personal/demo and invalid weekdays',()=>{
 const items=[{day_of_week:'Monday'},{day_of_week:'Thứ 3'},{event_date:'2026-12-06'},{event_date:'2026-12-07'}, {day_of_week:'Friday',repeat_until:'2026-12-03'}, {day_of_week:'Monday',repeat_until:'2026-11-30'}, {day_of_week:'Monday',event_type:'personal'}, {day_of_week:'Friday',is_demo:1},{day_of_week:'unknown'}];
 assert.equal(weeklyClasses(items,today),4);
 assert.equal(weeklyClasses([],today),0);assert.equal(weeklyClasses(null,today),null);
});
test('no invented 90-point target or current total; zero current is valid',()=>{
 assert.deepEqual(semesterGoal({current_total_score:0,target_score:85}),{current:0,target:85});
 assert.deepEqual(semesterGoal({}),{current:null,target:null});
 assert.deepEqual(semesterGoal({current_total_score:'0',target_score:0}),{current:null,target:null});
});
