import { useEffect, useId, useRef, useState } from 'react';
import { FileText, RefreshCw, ArrowUpRight, ScanText, UsersRound, TriangleAlert, X, BookOpen } from 'lucide-react';
import { api } from '../services/api.js';
import {overviewModel} from './activityOverviewModel.mjs';
import { markerParts } from './activityMarkers.mjs';

function MarkedText({ text,keywords=[] }) {
  return markerParts(text,3,keywords).map((part, i) => part.kind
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
export default function ActivityOverview({ activityId, source, activity={} }) {
  const titleId = useId(), dialogTitle = useId();
  const dialog = useRef(null);
  const [raw, setData] = useState(null);
  const data=overviewModel(raw,activity);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active=true,settled=false;
    setData(null);setError('');
    const timer=setTimeout(()=>{if(active&&!settled){settled=true;setError('Tải nội dung hơi lâu. Bạn có thể thử lại hoặc mở bài gốc.');}},8000);
    api.get(`/activities/${activityId}`).then(r=>{if(active&&!settled){settled=true;clearTimeout(timer);setData(r?.overview||{});}}).catch(()=>{if(active&&!settled){settled=true;clearTimeout(timer);setError('Chưa tải được bản tóm tắt đầy đủ.');}});
    return()=>{active=false;clearTimeout(timer);};
  },[activityId,retry]);
  const tiles = [
    { key:'highlights', title:'Nội dung nổi bật', Icon:ScanText, text:data.highlights?.[0], limit:data.audience?.length || data.notes?.length ? 115 : 180 },
    { key:'audience', title:'Ai có thể tham gia?', Icon:UsersRound, text:data.audience?.[0], limit:120 },
    { key:'registration', title:'Cách tham gia', Icon:BookOpen, text:data.registration?.[0], limit:120 },
    { key:'notes', title:'Cần chuẩn bị', Icon:TriangleAlert, text:data.preparation?.[0]||data.notes?.[0], count:data.preparation.length||data.notes.length, limit:155 },
  ].filter(item => item.text);
  const fullText = data?.source_text || [data?.intro, ...(data?.highlights || []), ...(data?.audience || []), ...(data?.notes || []),...(data?.registration||[]),...(data?.preparation||[])].filter(Boolean).join('\n\n');
  return <section className="activity-overview brief-overview" aria-labelledby={titleId} aria-busy={raw===null && !error}>
    <div className="activity-overview-heading"><FileText size={17} aria-hidden="true" /><h3 id={titleId}>Tóm tắt hoạt động</h3><span className="brief-excerpt-label">TRÍCH NỘI DUNG</span></div>
    {error&&<div className="activity-overview-unavailable" role="status"><p>{error}{data.from_preview?' Đang hiển thị trích đoạn đã tải từ danh sách.':''}</p><button className="btn btn-ghost" type="button" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={13}/>Thử lại</button></div>}
    {data.has_content ? <>
      {data.from_preview&&<p className="activity-overview-muted">Trích nhanh từ danh sách{raw===null&&!error?' · Đang tải bản đầy đủ…':''}</p>}
      {!data.intro&&!tiles.length&&<p className="activity-overview-muted">Nội dung đầy đủ vẫn có bên dưới. Bài đã lưu chưa tách được các ý chính rõ ràng.</p>}
      {data.intro&&<p className="activity-overview-intro"><MarkedText text={excerpt(data.intro,185)} keywords={data.key_terms}/></p>}
      <div className={`brief-insights ${tiles.length===1?'has-one':''}`}>{tiles.map(({key,title,Icon,text,limit,count=data[key]?.length||0})=><div className={`brief-insight insight-${key}`} key={key}><h4><Icon size={14} aria-hidden="true"/>{title}{count>1&&<button className="brief-insight-more" type="button" aria-label={`Xem đủ ${count} ý: ${title}`} onClick={()=>dialog.current?.showModal()}>+{count-1} ý</button>}</h4><p><MarkedText text={excerpt(text,limit)} keywords={data.key_terms}/></p></div>)}</div>
    </> : raw===null&&!error ? <p className="activity-overview-muted" role="status">Đang đọc nội dung đã lưu…</p> : !error&&<p className="activity-overview-muted">Chưa có mô tả trong dữ liệu đã lưu. Hãy xem bài đăng gốc để biết nội dung, đối tượng và yêu cầu tham gia.</p>}

    <div className="activity-overview-actions">
      {data?.has_content && <button className="brief-read-full" type="button" onClick={() => dialog.current?.showModal()}><BookOpen size={15} aria-hidden="true" />{data.from_preview?"Xem trích đoạn đã tải":"Đọc nội dung đầy đủ"} <ArrowUpRight size={13} aria-hidden="true" /></button>}
      {source ? <a className="detail-source-link" href={source} target="_blank" rel="noopener noreferrer">Bài đăng gốc<ArrowUpRight size={14} aria-hidden="true" /></a> : <span className="activity-overview-muted">Chưa có đường dẫn bài đăng gốc.</span>}
    </div>
    <dialog ref={dialog} className="brief-source-dialog" aria-labelledby={dialogTitle} onClick={e => { if (e.target === dialog.current) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } }}>
      <header><div><span>NỘI DUNG ĐÃ LƯU</span><h3 id={dialogTitle}>Thông tin hoạt động đầy đủ</h3></div><button className="btn btn-ghost" type="button" aria-label="Đóng nội dung đầy đủ" onClick={() => dialog.current?.close()}><X size={18} /></button></header>
      <div className="brief-source-scroll">
      {(data.highlights.length>1||data.audience.length>1||data.registration.length>1||data.notes.length>1||data.preparation.length>0)&&<section className="brief-source-keypoints" aria-label="Các ý chính và chuẩn bị">{[['highlights','Các ý nổi bật'],['audience','Ai có thể tham gia?'],['registration','Cách tham gia'],[data.preparation.length?'preparation':'notes','Cần chuẩn bị']].map(([key,label])=>data[key].length>0&&<div key={key}><h4>{label}</h4><ul>{data[key].map((item,index)=><li key={index}><MarkedText text={item} keywords={data.key_terms}/></li>)}</ul></div>)}</section>}
      <div className="brief-source-body"><p>{fullText.split('\n').map((line,index)=><span key={index}>{index>0&&<br/>}<MarkedText text={line} keywords={data.key_terms}/></span>)}</p></div>
      </div>
      <footer><span>Trích nguyên văn, chưa thay thế thông báo chính thức.</span>{source && <a href={source} target="_blank" rel="noopener noreferrer">Xem bài gốc <ArrowUpRight size={13} /></a>}</footer>
    </dialog>
  </section>;
}
