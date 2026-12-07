import test from 'node:test';import assert from 'node:assert/strict';
import {regulationPoints} from '../frontend/src/components/regulationPoints.mjs';
import {activityPoints,activityTeaser} from '../frontend/src/components/activityReading.mjs';
test('prominent activity amounts retain ranges, unknown and existing signs',()=>{
 for(const [raw,out] of [['5đ','+5đ'],['5–10đ','+5–10đ'],['+5đ','+5đ'],['Chưa đủ căn cứ','Chưa đủ căn cứ'],['−5đ','−5đ']])assert.equal(activityPoints({score_range:raw}),out);
});
test('duplicate titles are not repeated as fake summaries',()=>{
 assert.match(activityTeaser({title:'BÁO CÁO CHUYÊN ĐỀ',source_title:'ÁO CÁO CHUYÊN ĐỀ',preview:'ÁO CÁO CHUYÊN ĐỀ'}),/Xem nội dung/);
 assert.equal(activityTeaser({title:'Workshop',preview:'Thực hành kỹ năng.'}),'Thực hành kỹ năng.');
});
test('single rule rates preserve units and deduction sign',()=>{
 assert.deepEqual(regulationPoints('+15 điểm/học kỳ'),{kind:'single',value:'+15đ',unit:'mỗi học kỳ',original:'+15 điểm/học kỳ'});
 assert.equal(regulationPoints('−10 điểm trong học kỳ nhận quyết định').value,'−10đ');
 assert.equal(regulationPoints('−10 điểm trong học kỳ nhận quyết định').unit,'trong học kỳ nhận quyết định');
});
test('GPA tier boundaries are retained exactly, not rounded or re-scored',()=>{
 const p=regulationPoints('5,0–<6,5: +5; 6,5–<8,0: +7; 8,0–<9,0: +10; 9,0–10: +15');
 assert.equal(p.kind,'tiers');assert.deepEqual(p.rows.map(x=>x.label),['5,0–<6,5','6,5–<8,0','8,0–<9,0','9,0–10']);assert.deepEqual(p.rows.map(x=>x.value),['+5đ','+7đ','+10đ','+15đ']);
});
test('role tiers and multi-level deductions retain shared per-event unit',()=>{
 let p=regulationPoints('BTC: +10; cộng tác viên: +5 điểm/hoạt động');assert.equal(p.unit,'mỗi hoạt động');assert.equal(p.rows[1].label,'cộng tác viên');
 p=regulationPoints('Thiếu nội dung: −20 điểm/đợt; đủ nội dung nhưng thiếu/không đạt bài thu hoạch: −10 điểm/đợt');assert.equal(p.rows[1].value,'−10đ');assert.equal(p.unit,'mỗi đợt');
});
test('unfamiliar point prose is displayed unchanged, never guessed',()=>{
 assert.deepEqual(regulationPoints('Theo quyết định; không áp dụng chung'),{kind:'text',original:'Theo quyết định; không áp dụng chung'});
});

test('unlike tier units are not flattened into a misleading common rate',()=>{assert.equal(regulationPoints('A: +5 điểm/học kỳ; B: +10 điểm/đợt').kind,'text');});
