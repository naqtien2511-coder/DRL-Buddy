import { useEffect, useId, useRef, useState } from 'react';
import { FileText, RefreshCw, ArrowUpRight, ScanText, UsersRound, TriangleAlert, X, BookOpen } from 'lucide-react';
import { api } from '../services/api.js';
import { markerParts } from './activityMarkers.mjs';

function MarkedText({ text }) {
  return markerParts(text).map((part, i) => part.kind
    ? <mark className={`activity-marker marker-${part.kind}`} key={i}>{part.text}</mark>
    : part.text);
}
// Literal excerpts, not generated paraphrases. The complete saved text stays
// available in an accessible dialog; no fixed-height scroll cage in the brief.
function excerpt(text, max) {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const boundary = cut.lastIndexOf(' ');
  return cut.slice(0, boundary > max / 2 ? boundary : max) + '…';
}
export default function ActivityOverview({ activityId, source }) {
  const titleId = useId(), dialogTitle = useId();
  const dialog = useRef(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null); setError('');
    api.get(`/activities/${activityId}`).then(r => { if (active) setData(r.overview || {has_content:false}); }).catch(() => { if (active) setError('Chưa tải được nội dung tóm tắt.'); });
    return () => { active = false; };
  }, [activityId, retry]);
  const tiles = data ? [
    { key:'highlights', title:'Nội dung nổi bật', Icon:ScanText, text:data.highlights?.[0], limit:data.audience?.length || data.notes?.length ? 115 : 180 },
    { key:'audience', title:'Ai có thể tham gia?', Icon:UsersRound, text:data.audience?.[0], limit:120 },
    { key:'registration', title:'Cách tham gia', Icon:BookOpen, text:data.registration?.[0], limit:120 },
    { key:'notes', title:'Lưu ý trước khi tham gia', Icon:TriangleAlert, text:data.notes?.[0], limit:135 },
  ].filter(item => item.text) : [];
  const fullText = data?.source_text || [data?.intro, ...(data?.highlights || []), ...(data?.audience || []), ...(data?.notes || [])].filter(Boolean).join('\n\n');
  return <section className="activity-overview brief-overview" aria-labelledby={titleId} aria-busy={!data && !error}>
    <div className="activity-overview-heading"><FileText size={17} aria-hidden="true" /><h3 id={titleId}>Tóm tắt hoạt động</h3><span className="brief-excerpt-label">TRÍCH NỘI DUNG</span></div>
    {error ? <div className="activity-overview-unavailable" role="status"><p>{error} Bạn vẫn có thể mở bài đăng gốc.</p><button className="btn btn-ghost" type="button" onClick={() => setRetry(n => n + 1)}><RefreshCw size={13} />Thử lại</button></div> : !data ? <p className="activity-overview-muted" role="status">Đang đọc nội dung đã lưu…</p> : !data.has_content ? <p className="activity-overview-muted">Chưa có mô tả trong dữ liệu đã lưu. Hãy xem bài đăng gốc để biết nội dung, đối tượng và yêu cầu tham gia.</p> : <>
      {!data.intro && !tiles.length && <p className="activity-overview-muted">Chưa trích được đoạn mô tả rõ ràng từ bài đã lưu. Bạn có thể đọc nội dung đầy đủ bên dưới.</p>}
      {data.intro && <p className="activity-overview-intro"><MarkedText text={excerpt(data.intro, 185)} /></p>}
      <div className={`brief-insights ${tiles.length === 1 ? 'has-one' : ''}`}>{tiles.map(({key,title,Icon,text,limit}) => <div className={`brief-insight insight-${key}`} key={key}><h4><Icon size={14} aria-hidden="true" />{title}{data[key]?.length > 1 && <span title="Còn nội dung trong bản đầy đủ">+{data[key].length - 1}</span>}</h4><p><MarkedText text={excerpt(text,limit)} /></p></div>)}</div>
    </>}
    <div className="activity-overview-actions">
      {data?.has_content && <button className="brief-read-full" type="button" onClick={() => dialog.current?.showModal()}><BookOpen size={15} aria-hidden="true" />Đọc nội dung đầy đủ <ArrowUpRight size={13} aria-hidden="true" /></button>}
      {source ? <a className="detail-source-link" href={source} target="_blank" rel="noopener noreferrer">Bài đăng gốc<ArrowUpRight size={14} aria-hidden="true" /></a> : <span className="activity-overview-muted">Chưa có đường dẫn bài đăng gốc.</span>}
    </div>
    <dialog ref={dialog} className="brief-source-dialog" aria-labelledby={dialogTitle} onClick={e => { if (e.target === dialog.current) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } }}>
      <header><div><span>NỘI DUNG ĐÃ LƯU</span><h3 id={dialogTitle}>Thông tin hoạt động đầy đủ</h3></div><button className="btn btn-ghost" type="button" aria-label="Đóng nội dung đầy đủ" onClick={() => dialog.current?.close()}><X size={18} /></button></header>
      <div className="brief-source-body"><p><MarkedText text={fullText} /></p></div>
      <footer><span>Trích nguyên văn, chưa thay thế thông báo chính thức.</span>{source && <a href={source} target="_blank" rel="noopener noreferrer">Xem bài gốc <ArrowUpRight size={13} /></a>}</footer>
    </dialog>
  </section>;
}
