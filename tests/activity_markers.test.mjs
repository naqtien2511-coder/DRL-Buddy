import test from 'node:test';
import assert from 'node:assert/strict';
import { markerParts } from '../frontend/src/components/activityMarkers.mjs';

test('markers preserve source text and cap emphasis at three spans per paragraph', () => {
  for (const text of [
    'Trong hai ngày 26 và 27/11/2026, hội nghị về kỹ thuật dữ liệu, trí tuệ nhân tạo và bảo mật.',
    'Số lượng: 45 sinh viên (từ năm 2 trở lên)',
    'Thời hạn đăng ký: 18/11/2026. Sinh viên vắng mặt không phép sẽ vào Blacklist.',
    '14g00 - 16g00: tham quan văn phòng',
    '<script>alert(1)</script>',
    'Không có từ cần tô.',
  ]) {
    const parts = markerParts(text);
    assert.equal(parts.map(x => x.text).join(''), text);
    assert.ok(parts.filter(x => x.kind).length <= 3);
  }
});

test('date range, eligibility and source quantities are literal spans', () => {
  assert.equal(markerParts('26 và 27/11/2026')[0].kind, 'time');
  assert.equal(markerParts('45 sinh viên')[0].kind, 'fact');
  assert.equal(markerParts('từ năm 2 trở lên')[0].kind, 'fact');
  assert.equal(markerParts('Không có thông tin bổ sung.').filter(x => x.kind).length, 0);
});

test('seminar highlights preserve literal mathematical terms', () => {
  const text = 'Tìm hiểu nhóm aben tự do, nhóm tự do aben và các điều kiện về hạng.';
  const parts = markerParts(text);
  assert.equal(parts.map(p => p.text).join(''), text);
  assert.deepEqual(parts.filter(p => p.kind).map(p => p.text), ['nhóm aben tự do', 'nhóm tự do aben', 'điều kiện về hạng']);
});
