/** Present structured crawl counters, never infer them from technical logs. */
export function cleanCrawlMessage(value = '') {
  return String(value).replace(/([.!?])(?=[A-ZÀ-Ỹ])/gu, '$1 ').replace(/\s+/g, ' ').trim();
}

export function sourceProgressText(source) {
  const { state, scanned, kept, expired, collected = 0 } = source;
  if (state === 'queued') return 'Đang chờ lượt';
  if (state === 'fetching') {
    const message = cleanCrawlMessage(source.message);
    if (!message || /^(?:▶|Xong:)/u.test(message)) return message.startsWith('Xong:') ? 'Đang lọc bài' : 'Đang kết nối nguồn';
    return message.length > 115 ? message.slice(0, 112) + '…' : message;
  }
  if (state === 'saving') return `Đang lưu · ${collected} bài qua bộ lọc`;
  const label = state === 'error' ? 'Có lỗi' : 'Đã xong';
  if (Number.isFinite(scanned) && Number.isFinite(kept)) {
    if (scanned === 0) return `${label} · Chưa có bài mới để lọc`;
    const old = Number.isFinite(expired) ? ` (bỏ ${expired} bài cũ)` : '';
    return `${label} · Giữ lại ${kept}/${scanned} bài${old}`;
  }
  return `${label} · Giữ lại ${collected} bài`;
}

export function sourceScope(supported = [], saved = []) {
  const matched = supported.filter(s => saved.some(row => row.source_type === s.key)).length;
  return { total: supported.length, saved: matched, unsaved: supported.length - matched };
}
