import test from 'node:test';
import assert from 'node:assert/strict';
import {overviewModel} from '../frontend/src/components/activityOverviewModel.mjs';
import {activityCalendar,participationText} from '../frontend/src/components/activityTools.mjs';
import {markerParts} from '../frontend/src/components/activityMarkers.mjs';

test('partial/old API flags cannot hide actual saved excerpts',()=>{
 const m=overviewModel({has_content:false,highlights:['Thực hành mô hình dữ liệu.'],notes:'Bắt buộc điểm danh.'});
 assert.equal(m.has_content,true);assert.deepEqual(m.notes,['Bắt buộc điểm danh.']);
 assert.equal(overviewModel({intro:'Đoạn đã trích từ nguồn.'}).has_content,true);
 assert.deepEqual(overviewModel({highlights:[null,{},1,'Một ý','Một ý']}).highlights,['Một ý']);
});
test('fallback uses only saved preview, never activity title or invented eligibility',()=>{
 assert.equal(overviewModel(null,{title:'Not a description'}).has_content,false);
 const m=overviewModel(null,{preview:'Trích đoạn đã tải từ danh sách.'});assert.equal(m.from_preview,true);assert.equal(m.intro,'Trích đoạn đã tải từ danh sách.');
 assert.deepEqual(m.preparation,[]);assert.equal(overviewModel({},{}).has_content,false);
});
test('saved prose remains readable even if extractor fields are absent',()=>{
 const paragraph='Một đoạn mô tả đủ dài về nội dung thực tế của chương trình học thuật.';
 assert.equal(overviewModel({source_text:paragraph}).intro,paragraph);
});
test('source keyword markers escape regex punctuation and preserve exact text',()=>{
 const value='Nội dung A+B (C++) và các mô hình mới.';const parts=markerParts(value,3,['A+B (C++)']);
 assert.equal(parts.map(p=>p.text).join(''),value);assert.equal(parts.find(p=>p.kind)?.text,'A+B (C++)');
 assert.equal(markerParts('Minh chứng trước 12/12').filter(p=>p.kind).length,2);
});
test('calendar uses explicit Vietnam timezone, valid end only and no invented alarm/score',()=>{
 const a={id:23,title:'Hội thảo, dữ liệu; mới',start_time:'2026-12-12 09:30',end_time:'2026-12-12 11:00',location:'Phòng A1',registration_url:'https://example.test/register',url:'https://example.test/post'};
 const ics=activityCalendar(a,new Date('2026-11-30T00:00:00Z'));
 assert.match(ics,/DTSTART;TZID=Asia\/Ho_Chi_Minh:20261212T093000/);assert.match(ics,/DTEND;TZID=Asia\/Ho_Chi_Minh:20261212T110000/);assert.match(ics,/TZOFFSETTO:\+0700/);
 assert.match(ics,/SUMMARY:Hội thảo\\, dữ liệu\\; mới/);assert.doesNotMatch(ics,/VALARM|ATTENDEE/);assert.ok(ics.endsWith('\r\n'));
 const noEnd=activityCalendar({...a,end_time:null});assert.doesNotMatch(noEnd,/DTEND/);
});
test('invalid/incomplete dates do not enable a misleading calendar',()=>{
 for(const start_time of [null,'','12/12/2026','Chưa rõ','2026-02-30','2026-12-12 25:00','2026-12-12 09:99'])assert.equal(activityCalendar({start_time}),null);
 assert.match(activityCalendar({start_time:'2026-12-12'}),/DTSTART;VALUE=DATE:20261212/);
 assert.match(activityCalendar({start_time:'2026-12-12T09:00:00+07:00'}),/DTSTART:20261212T020000Z/);
});
test('calendar UTF8 folding and CRLF escaping cannot create extra events',()=>{
 const ics=activityCalendar({id:'23\r\nBEGIN:VEVENT',title:'Tên hoạt động '.repeat(20)+'\r\nBEGIN:VEVENT',start_time:'2026-12-12',url:'javascript:alert(1)'});
 for(const line of ics.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75);
 assert.equal(ics.split('\r\n').filter(s=>s==='BEGIN:VEVENT').length,1);assert.doesNotMatch(ics,/URL:javascript/);
});
test('participation copy includes known source fields only',()=>{
 assert.equal(participationText({title:'Hoạt động',registration_url:'javascript:alert(1)'}),'Hoạt động');
 assert.match(participationText({title:'A',registration_deadline:'2026-12-01',url:'https://example.test'}),/Hạn đăng ký/);
});

test('interaction audio is OFF unless a valid explicit opt-in is stored',async()=>{
 const {uiSoundEnabled,LIQUID_CUES}=await import('../frontend/src/services/uiSound.js');
 const original=globalThis.localStorage;
 try{
  for(const [value,expected] of [[null,false],['{}',false],['null',false],['bad json',false],['{"uiSound":false}',false],['{"uiSound":true}',true],['{"uiSound":"true"}',false]]){
   globalThis.localStorage={getItem:()=>value};assert.equal(uiSoundEnabled(),expected);
  }
  globalThis.localStorage={getItem:()=>{throw Error('Storage blocked');}};assert.equal(uiSoundEnabled(),false);
  assert.equal(LIQUID_CUES.nav[0],.055);assert.equal(LIQUID_CUES.nav[2],0);assert.equal(LIQUID_CUES.nav[3].length,1);assert.ok(LIQUID_CUES.nav[1]<=.05);
 }finally{if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;}
});
