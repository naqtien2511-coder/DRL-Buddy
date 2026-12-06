/** Literal, source-preserving spans only. No generated claims or HTML injection. */
const rules = [
  ['time', /\b\d{1,2}(?:\s*(?:và|[-–])\s*\d{1,2})?\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}\b/giu],
  ['time', /\b\d{1,2}(?:g|h|:)\d{2}(?:\s*(?:đến|[-–])\s*\d{1,2}(?:g|h|:)\d{2})?/giu],
  ['fact', /\b\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*(?:sinh viên|suất|người|điểm(?:\s*ĐRL)?|phút|giờ|VNĐ)/giu],
  ['time', /\b\d{1,2}\s*[/]\s*\d{1,2}\b(?!\s*[/]\s*\d)/giu],
  ['fact', /từ năm\s*\d+(?:\s*trở lên)?|sinh viên năm\s*\d+|miễn phí|tự túc(?:\s*(?:di chuyển|phương tiện))?/giu],
  ['notice', /(?:hạn|thời hạn) đăng ký|bắt buộc|vắng mặt không phép|blacklist|rớt môn|điểm danh|minh chứng|chứng nhận|không được hoàn(?:\s*phí)?/giu],
  ['topic', /nhóm aben tự do|nhóm tự do aben|điều kiện (?:về )?hạng|kỹ thuật dữ liệu|trí tuệ nhân tạo|an toàn thông tin|an ninh mạng|bảo mật(?: dữ liệu| AI)?|cơ hội việc làm|quy trình phỏng vấn|tham quan (?:công ty|văn phòng)|prompt engineering|học máy|AI tạo sinh|tình nguyện|hiến máu/giu],
];

export function markerParts(value, limit = 3, keywords = []) {
  const text = String(value ?? '');
  const candidates = [];
  rules.forEach(([kind, pattern], priority) => {
    // New RegExp avoids shared lastIndex state across render calls.
    for (const match of text.matchAll(new RegExp(pattern.source, pattern.flags))) {
      candidates.push({ start: match.index, end: match.index + match[0].length, kind, priority });
    }
  });
  for(const keyword of keywords){
    if(typeof keyword!=='string'||keyword.length<4||keyword.length>90)continue;
    const escaped=keyword.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    for(const match of text.matchAll(new RegExp(escaped,'giu')))candidates.push({start:match.index,end:match.index+match[0].length,kind:'topic',priority:rules.length});
  }
  candidates.sort((a, b) => a.priority - b.priority || a.start - b.start);
  const chosen = [];
  const seen = new Set();
  for (const item of candidates) {
    const key = text.slice(item.start, item.end).toLocaleLowerCase('vi');
    if (seen.has(key) || chosen.some(x => item.start < x.end && item.end > x.start)) continue;
    chosen.push(item); seen.add(key);
    if (chosen.length >= limit) break;
  }
  chosen.sort((a, b) => a.start - b.start);
  let cursor = 0;
  const parts = [];
  for (const item of chosen) {
    if (item.start > cursor) parts.push({ text: text.slice(cursor, item.start) });
    parts.push({ text: text.slice(item.start, item.end), kind: item.kind });
    cursor = item.end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}
