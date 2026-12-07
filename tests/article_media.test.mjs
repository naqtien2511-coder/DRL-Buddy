import test from 'node:test';import assert from 'node:assert/strict';
import {activityKind} from '../frontend/src/components/activityCard.mjs';
import {articleImageUrl,articleOrigin,publishedDate} from '../frontend/src/components/articleMedia.mjs';
test('public images retain query; executable URLs and local networks rejected',()=>{
 assert.equal(articleImageUrl('https://glib.hcmus.edu.vn/poster.jpg?itok=a'),'https://glib.hcmus.edu.vn/poster.jpg?itok=a');
 for(const u of ['javascript:alert(1)','data:image/png,x','http://localhost/x','http://127.0.0.1/x','http://192.168.1.1/x','http://169.254.169.254/x','http://[::1]/x','https://user:pass@school.test/a','https://school.test:9000/a','https://school.test/a.svg',null])assert.equal(articleImageUrl(u),'',String(u));
});
test('source attribution uses actual metadata; publication distinct from event date',()=>{
 assert.equal(articleOrigin({source_name:'Thư viện HCMUS'}),'Thư viện HCMUS');assert.equal(articleOrigin({url:'https://glib.hcmus.edu.vn/node/1'}),'glib.hcmus.edu.vn');assert.equal(articleOrigin({organizer:'Khoa'}),'Khoa');assert.equal(publishedDate('2026-11-27'),'27/11/2026');assert.equal(publishedDate('bad'),'');
});

test('library headings and uppercase Vietnamese Đ classify for display only',()=>{assert.equal(activityKind('BÁO CÁO CHUYÊN ĐỀ THƯ VIỆN SCOPUS').label,'Tri thức & thư viện');assert.equal(activityKind('CHUYÊN ĐỀ KỸ NĂNG').id,'skills');});
