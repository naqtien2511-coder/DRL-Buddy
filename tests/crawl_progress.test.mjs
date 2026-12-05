import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCrawlMessage, sourceProgressText, sourceScope, sourceCatalog } from '../frontend/src/components/crawlProgress.mjs';

test('compact status uses actual counters and avoids duplicate technical sentences', () => {
  assert.equal(sourceProgressText({state:'done', scanned:10, kept:1, expired:8}), 'Đã xong · Giữ lại 1/10 bài (bỏ 8 bài cũ)');
  assert.equal(sourceProgressText({state:'done', scanned:0, kept:0, expired:0}), 'Đã xong · Nguồn trả về 0 bài');
  assert.equal(sourceProgressText({state:'queued'}), 'Đang chờ lượt');
  assert.equal(sourceProgressText({state:'fetching',message:'Đang đọc bài mới 3: Seminar Đại số'}), 'Đang đọc bài mới 3: Seminar Đại số');
  assert.equal(cleanCrawlMessage('hoạt động.Bỏ 8 mục.\n Đã xong'), 'hoạt động. Bỏ 8 mục. Đã xong');
});

test('saved sources overlap supported sources by type, not total DB count', () => {
  const supported = Array.from({length:6}, (_,i) => ({key:`s${i}`}));
  const saved = [{source_type:'s0'}, {source_type:'s1'}, {source_type:'manual'}, {source_type:'s1'}];
  assert.deepEqual(sourceScope(supported,saved), {total:6,saved:2,unsaved:4});
  assert.deepEqual(sourceScope(supported,[]), {total:6,saved:0,unsaved:6});
});


test('failed/partial sources never imply no new posts; catalog fills missing URL without fake DB row',()=>{
 assert.match(sourceProgressText({state:'error',scanned:0,kept:0}),/Chưa xác định có bài mới/);
 assert.doesNotMatch(sourceProgressText({state:'error',scanned:0,kept:0}),/Đã xong|0 bài|Chưa có bài/);
 assert.match(sourceProgressText({state:'error',collected:2}),/2 bài; xem chi tiết xử lý/);
 const supported=Array.from({length:6},(_,i)=>({key:`s${i}`,name:`S${i}`,url:`https://school.test/${i}`}));
 const saved=[{id:12,source_type:'s1',url:''},{id:13,source_type:'s3',url:'https://school.test/saved'}, {id:14,source_type:'s5'}, {id:15,source_type:'manual',url:'local.pdf'}];
 const result=sourceCatalog(supported,saved);
 assert.equal(result.length,7);assert.equal(result.filter(s=>s.registered).length,4);
 assert.equal(result[1].url,supported[1].url);assert.equal(result[1].id,12);
 assert.equal(result[3].url,saved[1].url);assert.equal(result[0].registered,false);
 assert.equal(saved[0].url,'','does not mutate DB data');
});
