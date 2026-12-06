/** Use server counters/probe results, never invent an all-green health check. */
const count = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
export function healthFeedback(response) {
  const items = Array.isArray(response?.items) ? response.items : [];
  if (!items.length) return { type: 'warning', text: 'Chưa có kết quả kiểm tra nguồn từ máy chủ.' };
  let connected = 0, failed = 0, unreadable = 0, readable = 0, unvalidated = 0, unknown = 0, rssReadable = 0, rssUnreadable = 0;
  for (const item of items) {
    const raw = item.http_status ?? item.HTTP;
    const code = raw === null || raw === undefined || raw === '' ? NaN : Number(raw);
    const note = String(item.note ?? item['Chi tiết'] ?? '');
    if (item.error || code === 0 || code >= 400) failed++;
    else if (code === 200) {
      connected++;
      if (item.rss_readable === true) rssReadable++;
      else if (item.rss_readable === false) rssUnreadable++;
      else if (item.json_readable === false || /JSON không đọc được/i.test(note)) unreadable++;
      else if (item.json_readable === true) readable++;
      else unvalidated++;
    }
    else unknown++;
  }
  const parts = [`Đã kiểm tra: ${connected}/${items.length} nguồn phản hồi HTTP 200`];
  if (failed) parts.push(`${failed} nguồn lỗi kết nối/HTTP`);
  if (readable) parts.push(`${readable} nguồn đọc được JSON`);
  if (rssReadable) parts.push(`${rssReadable} nguồn đọc được RSS`);
  if (rssUnreadable) parts.push(`${rssUnreadable} nguồn chưa đọc được RSS`);
  if (unvalidated) parts.push(`${unvalidated} nguồn chưa xác minh nội dung`);
  if (unreadable) parts.push(`${unreadable} nguồn chưa đọc được JSON`);
  if (unknown) parts.push(`${unknown} nguồn chưa xác nhận kết nối`);
  return { type: failed || unreadable || rssUnreadable || unvalidated || unknown ? 'warning' : 'ok', text: parts.join(' · ') + '. Kết quả kết nối chưa đảm bảo quét được bài.' };
}
export function maintenanceFeedback(action, response) {
  if (response?.ok === false) throw new Error(response.error || response.message || 'Máy chủ chưa hoàn tất thao tác.');
  const r = response?.result;
  if (action === 'purge') return count(r?.deleted)
    ? `Đã dọn dẹp: xóa ${r.deleted} hoạt động đã qua ngày kết thúc. Mục không rõ ngày được giữ lại.`
    : 'Đã hoàn tất dọn bài hết hạn. Các mục chưa rõ ngày kết thúc được giữ lại.';
  if (action === 'merge') {
    if (!count(r?.rows_deleted) || !count(r?.groups_merged)) return 'Đã hoàn tất kiểm tra và gộp các bài đăng trùng lặp.';
    return r.rows_deleted === 0 ? 'Đã gộp 0 nhóm · xóa 0 bản ghi dư. Không phát hiện hoạt động trùng lặp.'
      : `Đã gộp ${r.groups_merged} nhóm hoạt động trùng · xóa ${r.rows_deleted} bản ghi dư.`;
  }
  return 'Đã hoàn tất thao tác.';
}
