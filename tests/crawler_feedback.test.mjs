import test from 'node:test';
import assert from 'node:assert/strict';
import { healthFeedback, maintenanceFeedback } from '../frontend/src/components/crawlerFeedback.mjs';
import { activityLocation,activityListLocation } from '../frontend/src/components/activityLocation.mjs';
test('health reports HTTP, JSON readability and unverified content separately', () => {
  const result = healthFeedback({items:[{HTTP:200, json_readable:true}, {HTTP:200,json_readable:false}, {HTTP:200}, {HTTP:503}, {HTTP:0}, {}]});
  assert.equal(result.type, 'warning');
  for (const text of ['3/6', '2 nguồn lỗi', '1 nguồn đọc được JSON', '1 nguồn chưa đọc được JSON', '1 nguồn chưa xác minh', '1 nguồn chưa xác nhận']) assert.ok(result.text.includes(text), result.text);
  assert.equal(healthFeedback({}).type, 'warning');
  assert.equal(healthFeedback({items:[{HTTP:200, 'Chi tiết':'JSON không đọc được'}]}).type,'warning');
  assert.match(healthFeedback({items:[{HTTP:200,json_readable:true}]}).text,/chưa đảm bảo quét được bài/);
});
test('maintenance preserves zero, real counters, missing/error responses', () => {
  assert.match(maintenanceFeedback('purge',{ok:true,result:{deleted:0}}), /xóa 0 hoạt động/);
  assert.match(maintenanceFeedback('purge',{result:{deleted:12}}), /xóa 12 hoạt động đã qua ngày kết thúc/);
  assert.match(maintenanceFeedback('merge',{result:{groups_merged:3,rows_deleted:7}}), /3 nhóm.*7 bản ghi/);
  assert.match(maintenanceFeedback('merge',{result:{groups_merged:0,rows_deleted:0}}), /0 nhóm.*0 bản ghi/);
  const missing=maintenanceFeedback('purge',{});
  assert.match(missing,/Các mục chưa rõ ngày kết thúc được giữ lại/);
  assert.doesNotMatch(missing,/xóa \d+ hoạt động/,'missing counter must not become an invented number');
  assert.throws(() => maintenanceFeedback('merge',{ok:false}), /chưa hoàn tất/);
});
test('only shorten explicit known room/address and retain full original', () => {
 const full = 'Phòng E307, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, P. Chợ Quán, TP. Hồ Chí Minh)';
 assert.deepEqual(activityLocation(full,'NVC'), {full,short:'Phòng E307',shortened:true,badge:'Cơ sở NVC'});
 assert.equal(activityLocation(full,'Linh Trung').short,full);
 assert.equal(activityLocation('227 Nguyễn Văn Cừ','NVC').shortened,false);
 assert.equal(activityLocation('Phòng E307, địa điểm khác','NVC').shortened,false);
 assert.equal(activityLocation('',null).short,'');
});


test('short venue labels use only explicit NVC or DHQG address/campus evidence',()=>{
 const nvc='Phòng F207, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, P. Chợ Quán, TP. Hồ Chí Minh)';
 const dhqg='Hội trường B, Trường Đại học Khoa học tự nhiên (Khu đô thị ĐHQG, Phường Đông Hòa, TP. Hồ Chí Minh)';
 assert.equal(activityListLocation(nvc,'NVC'),'Phòng F207 · Cơ sở NVC');
 assert.equal(activityListLocation(dhqg,'Linh Trung'),'Hội trường B · Cơ sở ĐHQG');
 assert.equal(activityLocation(dhqg,'').badge,'Cơ sở ĐHQG');
 assert.equal(activityLocation(dhqg,'').short,'Hội trường B');
 assert.equal(activityLocation(dhqg,'NVC').short,dhqg,'conflict is not silently resolved');
 assert.equal(activityLocation('Hội trường B','').badge,'','room alone is not campus evidence');
 assert.equal(activityListLocation('Hội trường B, Trường ĐH KHTN, ĐHQG-HCM',''),'Hội trường B, Trường ĐH KHTN, ĐHQG-HCM','affiliation is not a campus');
 assert.equal(activityLocation(dhqg,'Linh Trung').full,dhqg);
});


test('RSS health distinguishes valid feed and provider HTML errors', () => {
  const good=healthFeedback({items:[{HTTP:200,rss_readable:true,probe_kind:'rss'}]});
  assert.equal(good.type,'ok'); assert.match(good.text,/1 nguồn đọc được RSS/);
  const invalid=healthFeedback({items:[{HTTP:200,rss_readable:false,probe_kind:'rss'}]});
  assert.equal(invalid.type,'warning'); assert.match(invalid.text,/1 nguồn chưa đọc được RSS/);
});
