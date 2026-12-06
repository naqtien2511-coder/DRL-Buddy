import {ArrowDownToLine,FileJson,LoaderCircle,ShieldCheck} from 'lucide-react';

/** A drag affordance, not a modal: no focus trap, no click-blocking layer,
 * and no artificial wait for reading, validation or the network. */
export default function SyncDropOverlay({active,busy}){
 if(!active)return null;
 return <div className="drop-overlay on" role="status" aria-live="polite" aria-atomic="true">
  <section className={`drop-box ${busy?'is-busy':''}`}>
   <div className="drop-heading"><span className="drop-eyebrow">Đồng bộ HCMUS</span><span className="drop-key"><kbd>Esc</kbd> để đóng</span></div>
   <div className="drop-illustration" aria-hidden="true"><span className="drop-orbit drop-orbit-one"/><span className="drop-orbit drop-orbit-two"/><div className="drop-file"><FileJson size={39} strokeWidth={1.45}/><span>JSON</span></div><span className="drop-arrow">{busy?<LoaderCircle size={21}/>:<ArrowDownToLine size={21}/>}</span></div>
   <h2>{busy?'Buddy đang đồng bộ…':'Thả file, Buddy nhận ngay.'}</h2>
   <p className="drop-description">{busy?'Đợi lượt hiện tại hoàn tất rồi thả file tiếp theo nhé.':'Mang hồ sơ, tiến độ và thời khóa biểu về một nơi.'}</p>
   <div className="drop-target"><span>{busy?'Chưa nhận thêm file mới':'Thả một file JSON vào bất kỳ đâu'}</span><small>{busy?'Tránh đồng bộ trùng dữ liệu':'hcmus_sync*.json · Schema 2'}</small></div>
   <div className="drop-footer"><ShieldCheck size={15} aria-hidden="true"/><span>Không cần mật khẩu cổng trường</span></div>
  </section>
 </div>;
}

export function SyncTransferNotice({busy}){
 if(!busy)return null;
 return <div className="sync-transfer-notice" role="status" aria-live="polite"><LoaderCircle size={20} aria-hidden="true"/><div><strong>Đang đọc và đồng bộ dữ liệu…</strong><span>Bạn vẫn có thể dùng ứng dụng.</span></div></div>;
}
