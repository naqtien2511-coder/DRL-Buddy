import {Radar, Loader2, ArrowRight, RefreshCw, X} from 'lucide-react';

/** Truthful first-run feedback shared by Home and Warehouse. No fabricated activities. */
export default function CollectionNotice({collection:c,onOpenWarehouse,onOpenCrawler,onOpenIngest,compact=false}){
  if(c.phase==='idle')return null;
  const running=c.phase==='running'||c.phase==='starting';
  const failed=c.job?.sources?.filter(s=>s.state==='error').length||0;
  const added=c.job?.result?.saved?.n_activities;
  const savedPosts=c.job?.result?.saved?.n_posts;
  const inventory=c.job?.inventory;
  let title,description;
  if(running){
    title='Buddy đang tìm hoạt động đầu tiên cho bạn';
    description=c.job?`Đã xử lý ${c.job.completed}/${c.job.total} nguồn · ${c.job.n_records} bài qua bộ lọc (chưa phải số đã lưu).${Number.isFinite(savedPosts)?` Đã lưu mới ${savedPosts} bài đăng${Number.isFinite(added)?`, ${added} hoạt động`:""}.`:""} Số liệu trong kho cập nhật sau mỗi nguồn.`:'Kho chưa có hoạt động. Buddy tự bắt đầu một lượt quét nhanh từ các nguồn của trường; bạn không cần thiết lập nguồn.';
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
  if(compact && c.phase==='done' && c.count>0)return <section className="collection-notice is-compact" aria-label="Tự tìm hoạt động đầu tiên">
    <div><h2>Kho hoạt động đã sẵn sàng</h2><p role="status">{Number.isFinite(added)?`Đã thêm ${added} hoạt động.`:'Đã cập nhật kho.'}{failed?` ${failed}/${c.job.total} nguồn gặp lỗi.`:''}</p></div>
    <button className="btn btn-ghost" onClick={onOpenCrawler} aria-label="Xem chi tiết thu thập"><Radar size={17}/></button>
    <button className="btn btn-ghost" onClick={c.dismiss} aria-label="Đóng thông báo thu thập"><X size={16}/></button>
  </section>;
  return <section className={`collection-notice is-${c.phase}`} aria-label="Tự tìm hoạt động đầu tiên" aria-busy={running}>
    {c.phase==='done' && c.count>0 && <button type="button" className="btn btn-ghost collection-notice-close" onClick={c.dismiss} aria-label="Đóng thông báo thu thập"><X size={17}/></button>}
    <div className="collection-notice-copy"><span className="collection-notice-icon" aria-hidden="true">{running?<Loader2 size={20}/>:<Radar size={20}/>}</span><div><h2>{title}</h2><p role="status" aria-live="polite">{description}</p></div></div>
    {c.phase==='running'&&c.job?.total>0&&<progress value={c.job.completed} max={c.job.total} aria-label="Tiến độ tự thu thập"/>}
    {c.error&&['running','done'].includes(c.phase)&&<p role="alert">{c.error}</p>}
    <div className="collection-notice-actions">
      {c.count>0&&!running&&<button className="btn btn-primary" onClick={onOpenWarehouse}>Xem kho hoạt động<ArrowRight size={15}/></button>}
      {!running&&!(c.count>0)&&<button className="btn btn-primary" onClick={c.retry}><RefreshCw size={15}/>{c.phase==='paused'?'Kiểm tra lại tiến độ':'Thử thu thập lại'}</button>}
      <button className="btn btn-ghost" onClick={onOpenCrawler}>{running?'Xem tiến độ chi tiết':'Xem chi tiết thu thập'}<ArrowRight size={14}/></button>
      {!running&&!(c.count>0)&&<button className="btn btn-ghost" onClick={onOpenIngest}>Dán bài đăng để thêm</button>}
    </div>
  </section>;
}
