import test from 'node:test';
import assert from 'node:assert/strict';
import {overviewModel} from '../frontend/src/components/activityOverviewModel.mjs';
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
