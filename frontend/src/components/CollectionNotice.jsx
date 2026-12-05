import {useEffect,useRef} from 'react';
import CollectionProgress from './CollectionProgress.jsx';
import {Radar, Loader2, ArrowRight, RefreshCw, X, CheckCircle2, AlertTriangle} from 'lucide-react';

/** Truthful first-run feedback shared by Home and Warehouse. No fabricated activities. */
export default function CollectionNotice({collection:c,onOpenWarehouse,onOpenCrawler,onOpenIngest,compact=false}){
  const root=useRef(null),closing=useRef(null);
  useEffect(()=>()=>closing.current?.cancel(),[]);
  const dismiss=()=>{
    if(closing.current)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('[data-buddy-motion="off"]') || !root.current?.animate){c.dismiss();return;}
    const node=root.current;
    const animation=node.animate([{height:`${node.getBoundingClientRect().height}px`,opacity:1},{height:'0px',opacity:0,paddingTop:0,paddingBottom:0,marginBottom:0,borderTopWidth:0,borderBottomWidth:0}],{duration:280,easing:'cubic-bezier(.22,.8,.25,1)',fill:'forwards'});
    node.style.overflow='hidden';closing.current=animation;
    animation.finished.then(()=>{c.dismiss();closing.current=null;animation.cancel();node.style.overflow='';}).catch(()=>{});
  };
  const dismissLatest=useRef(dismiss);
  dismissLatest.current=dismiss;
  const failedSources=c.job?.sources?.filter(s=>s.state==='error').length||0;
  useEffect(()=>{
    // Only clean completion disappears. Never hide progress, partial errors or
    // a failed inventory refresh; no API call or new collection is triggered.
    if(c.phase!=='done'||c.count===null||!(c.count>=0)||c.error||failedSources)return;
    let timer;
    const finish=()=>{
      const node=root.current;
      // Keep actionable links available while the user reads/interacts.
      if(node&&(node.matches(':hover')||node.contains(document.activeElement))){timer=setTimeout(finish,1000);return;}
      dismissLatest.current();
    };
    timer=setTimeout(finish,5500);
    return()=>clearTimeout(timer);
  },[c.phase,c.job?.id,c.count,c.error,failedSources]);
  if(c.phase==='idle')return null;
  const running=c.phase==='running'||c.phase==='starting';
  const failed=c.job?.sources?.filter(s=>s.state==='error').length||0;
  const added=c.job?.result?.saved?.n_activities;
  const savedPosts=c.job?.result?.saved?.n_posts;
  const inventory=c.job?.inventory;
  let title,description;
  if(running){
    title='Buddy đang tìm hoạt động đầu tiên cho bạn';
    description=c.job?`Buddy đã xem ${c.job.completed}/${c.job.total} nguồn của trường.${Number.isFinite(savedPosts)?` Đã lưu ${savedPosts} bài đăng${Number.isFinite(added)?` và tìm được ${added} hoạt động`:''}.`:''} Bạn có thể xem kết quả trong kho ngay khi sẵn sàng.`:'Kho còn trống, Buddy đang tìm hoạt động từ các kênh của trường cho bạn. Không cần cài đặt nguồn trước.';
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
    return <section ref={root} className={`collection-notice is-ready ${compact?'is-compact':''} ${failed?'has-source-errors':''}`} aria-label="Tự tìm hoạt động đầu tiên">
      <span className="collection-ready-icon" aria-hidden="true">{failed?<AlertTriangle size={20}/>:<CheckCircle2 size={20}/>}</span>
      <div className="collection-ready-copy"><h2>Kho hoạt động đã sẵn sàng</h2><p role="status" aria-live="polite">{summary}{failed?` ${failed}/${c.job.total} nguồn gặp lỗi.`:''}{c.error?` ${c.error}`:''}</p></div>
      <div className="collection-ready-actions">
        <button type="button" className="collection-ready-details" onClick={onOpenCrawler} aria-label="Xem chi tiết thu thập">Xem chi tiết thu thập<ArrowRight size={14}/></button>
        {!compact&&<button type="button" className="collection-ready-warehouse" onClick={onOpenWarehouse}>Xem kho<ArrowRight size={14}/></button>}
        <button type="button" className="collection-ready-close" onClick={dismiss} aria-label="Đóng thông báo thu thập"><X size={17}/></button>
      </div>
    </section>;
  }
  return <section ref={root} className={`collection-notice is-${c.phase}`} aria-label="Tự tìm hoạt động đầu tiên" aria-busy={running}>
    <div className="collection-notice-copy"><span className="collection-notice-icon" aria-hidden="true">{running?<Loader2 size={20}/>:<Radar size={20}/>}</span><div><h2>{title}</h2><p role="status" aria-live="polite">{description}</p></div></div>
    {running&&<CollectionProgress job={c.job}/>}
    {c.error&&['running','done'].includes(c.phase)&&<p role="alert">{c.error}</p>}
    <div className="collection-notice-actions">
      {c.count>0&&!running&&<button className="btn btn-primary" onClick={onOpenWarehouse}>Xem kho hoạt động<ArrowRight size={15}/></button>}
      {!running&&!(c.count>0)&&<button className="btn btn-primary" onClick={c.retry}><RefreshCw size={15}/>{c.phase==='paused'?'Kiểm tra lại tiến độ':'Thử thu thập lại'}</button>}
      <button className="btn btn-ghost" onClick={onOpenCrawler}>{running?'Xem tiến độ chi tiết':'Xem chi tiết thu thập'}<ArrowRight size={14}/></button>
      {!running&&!(c.count>0)&&<button className="btn btn-ghost" onClick={onOpenIngest}>Dán bài đăng để thêm</button>}
    </div>
  </section>;
}
