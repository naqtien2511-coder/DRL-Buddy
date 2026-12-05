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
  if (state === 'error') return collected > 0 ? `Có lỗi · Đã lấy được ${collected} bài; xem chi tiết xử lý` : 'Chưa hoàn tất nguồn · Chưa xác định có bài mới';
  const label = 'Đã xong';
  if (Number.isFinite(scanned) && Number.isFinite(kept)) {
    if (scanned === 0) return `${label} · Nguồn trả về 0 bài`;
    const old = Number.isFinite(expired) ? ` (bỏ ${expired} bài cũ)` : '';
    return `${label} · Giữ lại ${kept}/${scanned} bài${old}`;
  }
  return `${label} · Giữ lại ${collected} bài`;
}

export function sourceScope(supported = [], saved = []) {
  const matched = supported.filter(s => saved.some(row => row.source_type === s.key)).length;
  return { total: supported.length, saved: matched, unsaved: supported.length - matched };
}


/** Supported adapters are a catalog, not rows fabricated in the saved-source DB. */
export function sourceCatalog(supported = [], saved = []) {
  const keys = new Set(supported.map(s => s.key));
  return [...supported.map(s => {
    const row = saved.find(r => r.source_type === s.key);
    return {...row, key:s.key, name:row?.name || s.name, source_type:s.key,
      url:row?.url || row?.base_url || s.url || '', enabled:row?.enabled ?? 1,
      registered:Boolean(row), catalogued:true};
  }), ...saved.filter(r => !keys.has(r.source_type)).map(r => ({...r,registered:true}))];
}
