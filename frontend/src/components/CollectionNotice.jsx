import {useEffect,useRef,useState} from 'react';
import DashboardStickerIcon from './DashboardStickerIcon.jsx';
import CollectionProgress from './CollectionProgress.jsx';
import CollectionCountdown,{collectionMotionAllowed} from './CollectionCountdown.jsx';
import {Radar, ArrowRight, RefreshCw, X, AlertTriangle} from 'lucide-react';

/** Truthful first-run feedback shared by Home and Warehouse. No fabricated activities. */
export default function CollectionNotice({collection:c,onOpenWarehouse,onOpenCrawler,onOpenIngest,compact=false}){
  const root=useRef(null),slot=useRef(null),closing=useRef(null),face=useRef(null);
  useEffect(()=>{
    closing.current?.cancel();face.current?.cancel();closing.current=null;
    if(slot.current){delete slot.current.dataset.closing;slot.current.removeAttribute('inert');}
    return()=>{closing.current?.cancel();face.current?.cancel();};
  },[c.job?.id,c.phase]);
  const dismiss=()=>{
    if(closing.current)return;
    if(!collectionMotionAllowed() || !slot.current?.animate){c.dismiss();return;}
    const shell=slot.current,node=root.current;
    shell.dataset.closing='true';shell.setAttribute('inert','');
    // Only the outer, undecorated slot shrinks. The receipt retains its natural
    // dimensions: no min-height clamp, shrinking padding/borders or text reflow.
    const animation=shell.animate([{height:`${shell.getBoundingClientRect().height}px`},{height:'0px'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
    face.current=node.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-6px)'}],{duration:180,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
    closing.current=animation;
    animation.finished.then(()=>{c.dismiss();}).catch(()=>{});
  };
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{if(closing.current&&!collectionMotionAllowed())c.dismiss();};
    media.addEventListener('change',sync);window.addEventListener('settings:changed',sync);
    return()=>{media.removeEventListener('change',sync);window.removeEventListener('settings:changed',sync);};
  },[c.dismiss]);
  const dismissLatest=useRef(dismiss);
  dismissLatest.current=dismiss;
  const failedSources=c.job?.sources?.filter(s=>s.state==='error').length||0;
  const autoDismiss=c.phase==='done'&&c.count!==null&&c.count>=0&&!c.error&&!failedSources;
  const [hovered,setHovered]=useState(false),[focused,setFocused]=useState(false);
  const paused=hovered||focused;
  const interaction={onPointerEnter:()=>setHovered(true),onPointerLeave:()=>setHovered(false),onFocusCapture:()=>setFocused(true),onBlurCapture:event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}};
  const countdown=autoDismiss&&<CollectionCountdown paused={paused} jobId={c.job?.id} onExpire={()=>dismissLatest.current()}/>;
  if(c.phase==='idle')return null;
  const running=c.phase==='running'||c.phase==='starting';
  const failed=c.job?.sources?.filter(s=>s.state==='error').length||0;
  const added=c.job?.result?.saved?.n_activities;
  const savedPosts=c.job?.result?.saved?.n_posts;
  const inventory=c.job?.inventory;
  let title,description;
  if(running){
    title='Buddy đang tìm hoạt động đầu tiên cho bạn';
    description=c.job?`${Number.isFinite(savedPosts)?`Đã lưu ${savedPosts} bài đăng${Number.isFinite(added)?` và tìm được ${added} hoạt động`:''}.`:'Buddy đang đọc và đối chiếu dữ liệu từ các kênh của trường.'} Kết quả được cập nhật vào Kho trong khi thu thập.`:'Kho còn trống, Buddy đang tìm hoạt động từ các kênh của trường cho bạn. Không cần cài đặt nguồn trước.';
  }else if(c.phase==='done'){
    title=c.count===null?'Đã quét xong, chưa tải lại được kho':c.count>0?'Kho hoạt động đã sẵn sàng':'Đã quét xong, chưa tìm được hoạt động mới';
    description=c.count===null?'Dữ liệu đã lưu vẫn được giữ. Mở kho hoặc xem chi tiết để kiểm tra kết quả.':c.count>0?`${Number.isFinite(added)?`Lượt quét đã thêm ${added} hoạt động. `:''}Bạn có thể xem chi tiết và chọn hoạt động phù hợp.`:'Các nguồn vừa quét chưa cung cấp hoạt động mới có thể lưu. Bạn có thể thử lại hoặc dán một bài đăng để phân tích.';
    if(Number.isFinite(inventory?.n_posts)&&Number.isFinite(inventory?.n_activities))description+=` Tổng trong kho sau lượt quét: ${inventory.n_posts} bài đăng · ${inventory.n_activities} hoạt động.`;
    if(failed)description+=` ${failed}/${c.job.total} nguồn gặp lỗi; xem chi tiết để biết nguồn nào.`;
  }else if(c.phase==='cooldown'){
    title='Kho vẫn chưa có hoạt động';
    description='Hệ thống đã nhận một lượt tự quét gần đây nên chưa tự chạy lặp lại. Bạn có thể chủ động thử lại hoặc thêm nội dung bài đăng.';
  }else{
    title=c.phase==='paused'?'Chưa cập nhật được tiến độ':'Chưa hoàn tất thu thập hoạt động';
    description=c.error||'Bạn có thể thử lại hoặc xem chi tiết các nguồn thu thập.';
  }
  if(c.phase==='done' && c.count>0){
    const posts=Number.isSafeInteger(inventory?.n_posts)&&inventory.n_posts>=0?inventory.n_posts:null;
    const summary=Number.isSafeInteger(added)&&added>=0
      ? `${added>0?`Đã thêm ${added} hoạt động mới`:'Không thêm hoạt động mới'}${posts!==null?` (${posts} bài đăng trong kho).`:'.'}`
      : `Đã cập nhật kho${posts!==null?` (${posts} bài đăng).`:'.'}`;
    return <div ref={slot} className="collection-notice-slot"><section ref={root} {...interaction} className={`collection-notice is-ready ${compact?'is-compact':''} ${failed?'has-source-errors':''}`} aria-label="Tự tìm hoạt động đầu tiên">
      <span className="collection-ready-icon" aria-hidden="true">{failed?<AlertTriangle size={20}/>:<DashboardStickerIcon kind="verified"/>}</span>
      <div className="collection-ready-copy"><div className="collection-ready-heading"><h2>Kho hoạt động đã sẵn sàng</h2>{autoDismiss&&<span className="collection-dismiss-label">{paused?'Đang giữ':'Tự ẩn sau 5,5s'}</span>}</div><p role="status" aria-live="polite">{summary}{failed?` ${failed}/${c.job.total} nguồn gặp lỗi.`:''}{c.error?` ${c.error}`:''}</p></div>
      <div className="collection-ready-actions">
        <button type="button" className="collection-ready-details" onClick={onOpenCrawler} aria-label="Xem chi tiết thu thập">Xem chi tiết thu thập<ArrowRight size={14}/></button>
        {!compact&&<button type="button" className="collection-ready-warehouse" onClick={onOpenWarehouse}>Xem kho<ArrowRight size={14}/></button>}
        <button type="button" className="collection-ready-close" onClick={dismiss} aria-label="Đóng thông báo thu thập"><X size={17}/></button>
      </div>
      {countdown}
    </section></div>;
  }
  return <div ref={slot} className="collection-notice-slot"><section ref={root} {...interaction} className={`collection-notice is-${c.phase}`} aria-label="Tự tìm hoạt động đầu tiên" aria-busy={running}>
    <div className="collection-notice-copy"><span className="collection-notice-icon" aria-hidden="true">{running?<svg className="collection-scanner" data-original-drawing="buddy-source-scanner" viewBox="0 0 44 44" fill="none"><path d="M12 8L29 10L32 35L10 34Z" fill="currentColor" opacity=".13"/><path d="M12 8L29 10L32 35L10 34Z M17 15L25 16M16 21L27 22M16 27L22 28" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><circle cx="30" cy="29" r="7" fill="var(--scan-icon-bg)" stroke="currentColor" strokeWidth="1.7"/><path d="M35 34L39 38M27 29L29 31L33 27" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 16V10Q6 5 11 5H17M27 5H33Q38 5 38 10V16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity=".5"/></svg>:<Radar size={20}/>}</span><div><div className="collection-scan-heading"><h2>{title}</h2>{running&&<span className="collection-scan-status"><i aria-hidden="true"/>Đang thu thập</span>}</div><p role="status" aria-live="polite">{description}</p></div></div>
    {running&&<CollectionProgress job={c.job}/>}
    {c.error&&['running','done'].includes(c.phase)&&<p role="alert">{c.error}</p>}
    <div className="collection-notice-actions">
      {c.count>0&&!running&&<button className="btn btn-primary" onClick={onOpenWarehouse}>Xem kho hoạt động<ArrowRight size={15}/></button>}
      {!running&&!(c.count>0)&&<button className="btn btn-primary" onClick={c.retry}><RefreshCw size={15}/>{c.phase==='paused'?'Kiểm tra lại tiến độ':'Thử thu thập lại'}</button>}
      <button className="btn btn-ghost" onClick={onOpenCrawler}>{running?'Xem tiến độ chi tiết':'Xem chi tiết thu thập'}<ArrowRight size={14}/></button>
      {!running&&!(c.count>0)&&<button className="btn btn-ghost" onClick={onOpenIngest}>Dán bài đăng để thêm</button>}
    </div>
    {countdown}
  </section></div>;
}
