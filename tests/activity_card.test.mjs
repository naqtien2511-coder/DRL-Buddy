import test from 'node:test';
import assert from 'node:assert/strict';
import {activityKind,activityWhen} from '../frontend/src/components/activityCard.mjs';
test('discovery categories describe literal title, independently of score/verification',()=>{
 assert.equal(activityKind('Thông báo Seminar Xác suất – Thống kê').id,'academic');
 assert.equal(activityKind('Đăng ký tham quan công ty DXC').id,'career');
 assert.equal(activityKind('Chương trình tập huấn sinh viên').id,'skills');
 assert.equal(activityKind('Hiến máu tình nguyện').id,'community');
 assert.equal(activityKind('Thông báo mới').id,'event');
 assert.equal(activityKind().id,'event');
});
test('cards show saved date/time only and do not invent missing times',()=>{
 assert.match(activityWhen('2026-12-05 14:00'),/5\/12\/2026.*14:00/);
 assert.equal(activityWhen('2026-12-05 00:00'),'5/12/2026');
 assert.equal(activityWhen('2026-12-05'),'5/12/2026');
 assert.equal(activityWhen(''),'Chưa cập nhật thời gian');
 assert.equal(activityWhen('Chưa rõ'),'Chưa rõ');
});
