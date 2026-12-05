import test from 'node:test';
import assert from 'node:assert/strict';
import {activityMap} from '../frontend/src/components/activityMap.mjs';

test('map searches only the full literal place, preserving Vietnamese and punctuation',()=>{
 const address='Phòng E307, Trường Đại học Khoa học tự nhiên (227 Nguyễn Văn Cừ, TP. Hồ Chí Minh)';
 const map=activityMap(address);
 assert.equal(map.query,address);
 assert.equal(new URL(map.search).hostname,'www.google.com');
 assert.equal(new URL(map.search).searchParams.get('query'),address);
 assert.equal(new URL(map.directions).searchParams.get('destination'),address);
 assert.equal(new URL(map.embed).searchParams.get('q'),address);
 assert.equal(new URL(map.embed).searchParams.get('output'),'embed');
 assert.ok(!('coordinates' in map));
});
test('missing, vague, room-only and online venues never get a guessed map',()=>{
 for(const location of ['',null,'Chưa cập nhật','Đang cập nhật','Chưa rõ địa điểm','Không rõ','Sẽ thông báo sau','N/A','---','Phòng E307','Hội trường A','Online qua Zoom','Trực tuyến','Microsoft Teams','Google Meet','https://meet.google.com/abc-def','227 Nguyễn Văn Cừ / online Zoom'])assert.equal(activityMap(location),null,location);
});
test('untrusted characters remain encoded query text, never a URL origin or script',()=>{
 const query='227 Nguyễn Văn Cừ & output=evil # <script>alert(1)</script>';
 const map=activityMap(query);
 assert.equal(new URL(map.embed).searchParams.get('q'),query);
 assert.equal(new URL(map.embed).searchParams.get('output'),'embed');
 assert.equal(new URL(map.embed).protocol,'https:');
});
