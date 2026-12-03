import { useEffect, useId, useState } from 'react';
import { FileText, ChevronDown, RefreshCw, ArrowUpRight } from 'lucide-react';
import { api } from '../services/api.js';
import { markerParts } from './activityMarkers.mjs';

function MarkedText({ text }) {
  return markerParts(text).map((part, i) => part.kind
    ? <mark className={`activity-marker marker-${part.kind}`} key={i}>{part.text}</mark>
    : part.text);
}

/** Fetch content only when a detail is opened, keeping list requests lightweight. */
export default function ActivityOverview({ activityId, source, children }) {
  const titleId = useId();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null); setError('');
    api.get(`/activities/${activityId}`).then(r => { if (active) setData(r.overview || {has_content:false}); }).catch(() => { if (active) setError('Chưa tải được nội dung tóm tắt.'); });
    return () => { active = false; };
  }, [activityId, retry]);
  return <section className="activity-overview" aria-labelledby={titleId} aria-busy={!data && !error}>
    <div className="activity-overview-heading"><FileText size={17} aria-hidden="true" /><h3 id={titleId}>Tóm tắt hoạt động</h3></div>
    {error ? <div className="activity-overview-unavailable" role="status"><p>{error} Bạn vẫn có thể mở bài đăng gốc bên dưới.</p><button className="btn btn-ghost" type="button" onClick={() => setRetry(n => n + 1)}><RefreshCw size={13} />Thử lại</button></div> : !data ? <p className="activity-overview-muted" role="status">Đang đọc nội dung đã lưu…</p> : !data.has_content ? <p className="activity-overview-muted">Chưa có mô tả trong dữ liệu đã lưu. Hãy xem bài đăng gốc để biết nội dung, đối tượng và yêu cầu tham gia.</p> : <>
      {data.intro && <p className="activity-overview-intro"><MarkedText text={data.intro} /></p>}
      {data.highlights?.length > 0 && <div className="activity-overview-block"><h4>Hoạt động có gì?</h4><ul>{data.highlights.map((text, i) => <li key={i}><MarkedText text={text} /></li>)}</ul></div>}
      {data.audience?.length > 0 && <div className="activity-overview-block"><h4>Đối tượng / Số lượng</h4>{data.audience.map((text, i) => <p key={i}><MarkedText text={text} /></p>)}</div>}
      {data.notes?.length > 0 && <details className="activity-overview-notes"><summary>Lưu ý trước khi tham gia <ChevronDown size={15} aria-hidden="true" /></summary><ul>{data.notes.map((text, i) => <li key={i}><MarkedText text={text} /></li>)}</ul></details>}
      <p className="activity-overview-attribution">Trích từ nội dung đã lưu, chưa thay thế thông báo chính thức. Quyền lợi và điểm ĐRL cần được đối chiếu, xác minh.</p>
    </>}
    {children}
    <div className="activity-overview-actions">
      {data?.has_content && <details className="activity-overview-source"><summary>Đọc toàn bộ nội dung đã lưu <ChevronDown size={15} aria-hidden="true" /></summary><p>{data.source_text}</p></details>}
      {source ? <a className="detail-source-link" href={source} target="_blank" rel="noopener noreferrer">Xem bài đăng gốc<ArrowUpRight size={14} aria-hidden="true" /></a> : <span className="activity-overview-muted">Chưa có đường dẫn bài đăng gốc trong dữ liệu đã lưu.</span>}
    </div>
  </section>;
}
