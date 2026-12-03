import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCrawlMessage, sourceProgressText, sourceScope } from '../frontend/src/components/crawlProgress.mjs';

test('compact status uses actual counters and avoids duplicate technical sentences', () => {
  assert.equal(sourceProgressText({state:'done', scanned:10, kept:1, expired:8}), 'Đã xong · Giữ lại 1/10 bài (bỏ 8 bài cũ)');
  assert.equal(sourceProgressText({state:'done', scanned:0, kept:0, expired:0}), 'Đã xong · Chưa có bài mới để lọc');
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
