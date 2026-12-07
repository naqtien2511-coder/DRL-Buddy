import { friendlyError } from "../services/friendlyError.mjs";
import WorkspaceStickerIcon from "./WorkspaceStickerIcon.jsx";
import { useEffect, useRef, useState, useId } from "react";
import {importSyncJson} from "../services/syncImport.js";
import useSyncBusy from "./useSyncBusy.js";
import {carriesFiles} from "./useGlobalFileDrop.js";
import { useToast } from "../context/ToastContext.jsx";
import { FileJson, UploadCloud, Zap, Check, ArrowUpRight, CircleHelp, ChevronDown, Download, Play, X, LoaderCircle, AlertCircle } from "lucide-react";

/** Thẻ đồng bộ: textarea 90px (3-4 dòng) + kéo-thả file JSON + nút chạy. */
export default function SyncCard({ onSynced, syncStatus, accountUser }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState(null); // {type, text}
  const busy=useSyncBusy();
  const [dragging,setDragging]=useState(false);
  useEffect(()=>{const reset=()=>setDragging(false);const key=e=>{if(e.key==='Escape')reset();};window.addEventListener('keydown',key);window.addEventListener('drop',reset);window.addEventListener('dragend',reset);window.addEventListener('blur',reset);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('drop',reset);window.removeEventListener('dragend',reset);window.removeEventListener('blur',reset);};},[]);
  useEffect(()=>{if(busy)setDragging(false);},[busy]);
  const syncState=busy?'busy':dragging?'dragging':msg?.type==='ok'?'success':msg?.type==='err'?'error':'idle';
  const fileRef = useRef(null);
  const [videoOpen,setVideoOpen]=useState(false),[videoError,setVideoError]=useState(false);
  const videoRef=useRef(null);
  useEffect(()=>{const player=videoRef.current;return()=>{if(player){player.pause();player.removeAttribute('src');player.load();}};},[videoOpen]);
  const [guideOpen,setGuideOpen]=useState(false);
  const guideId=useId(),guideRef=useRef(null),guideFrame=useRef(null);
  useEffect(()=>()=>cancelAnimationFrame(guideFrame.current),[]);
  const showGuide=()=>{setGuideOpen(true);cancelAnimationFrame(guideFrame.current);guideFrame.current=requestAnimationFrame(()=>{const node=guideRef.current;node?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]')?'instant':'smooth',block:'center'});node?.querySelector('summary')?.focus({preventScroll:true});});};

  // Share a synchronous import lock with the page-wide drop handler, including
  // file reading. A second drop/picker/submit cannot start a duplicate POST.
  const run = async input => {
    if(busy)return;
    setMsg({type:"info",text:"Đang kiểm tra và đồng bộ…"});
    try{
      const r=await importSyncJson({...input,onRead:setText});
      if(!r)return;
      if(r.ok){
        const res=r.result||{};
        setMsg({type:"ok",text:`OK, SV ${res.student_id||"—"} · ${res.semester||"—"} · ${res.n_progress??0} tiến độ · ${res.n_timetable??0} tiết TKB`});
        toast("Đồng bộ dữ liệu thành công","ok");
        setGuideOpen(false);onSynced?.();
      }else{
        const message=friendlyError("Thiếu trường dữ liệu: "+(r.errors||[]).join(" · "));
        setMsg({type:"err",text:message});
        toast(message,"err");
      }
    }catch(error){const message=friendlyError(error);setMsg({type:"err",text:message});toast(message,"err");}
  };
  const onFile=file=>{if(file)void run({file});};
  const submitText=()=>void run({text});

  return (
    <section className="card sync-card workspace-card overflow-hidden p-5 sm:p-6" aria-labelledby="sync-title" aria-busy={busy} data-sync-state={syncState}>
      <header className="workspace-heading">
        <span className="workspace-icon sync-icon"><WorkspaceStickerIcon kind="papers"/></span>
        <div>
          <h2 id="sync-title">Dữ liệu HCMUS</h2>

        </div>
      </header>

      <div className="sync-format-row"><span>File JSON HCMUS</span><div className="sync-format-badges"><span className="workspace-chip">Schema 2</span><button type="button" className="sync-guide-quick" aria-controls={guideId} aria-expanded={guideOpen} onClick={showGuide}><CircleHelp size={14}/>Cách lấy file?</button></div></div>

      <button
        type="button"
        className={`sync-dropzone w-full ${dragging?"is-dragging":""}`}
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => { if (!carriesFiles(e)) return; e.preventDefault(); e.stopPropagation(); setDragging(true); }}
        onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDragging(false);}}
        onDrop={e => {
          if (!carriesFiles(e)) return;
          e.preventDefault(); e.stopPropagation();
          setDragging(false);
          const files=Array.from(e.dataTransfer.files||[]);
          if(files.length>1){toast("Mỗi lần chỉ thả một file JSON nhé.","err");return;}
          if (!busy) onFile(files[0]);
        }}
      >
        <svg className="sync-dashed-outline" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" rx="17" /></svg>
        <span className="sync-upload-icon">{busy?<LoaderCircle size={30} strokeWidth={1.6} aria-hidden="true"/>:syncState==='success'?<Check size={30} aria-hidden="true"/>:syncState==='error'?<AlertCircle size={30} aria-hidden="true"/>:<UploadCloud size={30} strokeWidth={1.6} aria-hidden="true"/>}</span>
        <strong>{busy ? "Đang đồng bộ dữ liệu…" : dragging ? "Thả file để đồng bộ" : syncState==='success'?"Đã đồng bộ dữ liệu":"Thả file JSON tại đây"}</strong>

        <span className="sync-file-action">Chọn file JSON <ArrowUpRight size={14} aria-hidden="true" /></span>
      </button>
      <input
        ref={fileRef} type="file" accept=".json,application/json" className="hidden"
        aria-label="Chọn tệp dữ liệu JSON"
        onChange={e => { onFile(e.target.files?.[0]); e.target.value = ""; }}
      />
      <div className="sync-auto-note"><Check size={14} aria-hidden="true" /> Tự động đồng bộ khi chọn file</div>
      <p className="sync-storage-note" role="status">{Number(syncStatus?.count)>0
        ? (accountUser?'Đã lưu theo tài khoản. Không cần nhập lại.':'Phiên khách: đăng nhập rồi nhập lại file để lưu.')
        : (accountUser?'Dữ liệu lưu riêng theo tài khoản.':'Đăng nhập trước để lưu dữ liệu theo tài khoản.')}</p>


      <details className="sync-manual-entry"><summary>Dán JSON thủ công</summary><div className="sync-manual-content">
      <label className="sr-only" htmlFor="sync-json">Nội dung JSON</label>
      <div className="sync-editor">
        <div className="sync-editor-heading"><span className="flex items-center gap-1.5"><FileJson size={12} aria-hidden="true" /> JSON</span><span>Dán dữ liệu bên dưới</span></div>
        <textarea
          id="sync-json"
          className="input font-mono"
          placeholder={'{\n  "sync_source": "hcmus",\n  "student_profile": { ... }\n}'}
          value={text} spellCheck={false} onChange={e => setText(e.target.value)}
        />
      </div>
      <button className="btn btn-primary sync-submit mt-3 w-full" onClick={submitText} disabled={busy || !text.trim()}>
        <Zap size={15} /> {busy ? "Đang đồng bộ…" : "Đồng bộ nội dung JSON"}
      </button>
      </div></details>
      <details ref={guideRef} id={guideId} className="sync-json-guide" data-testid="sync-file-guide" open={guideOpen} onToggle={e=>{setGuideOpen(e.currentTarget.open);if(!e.currentTarget.open)setVideoOpen(false);}}>
        <summary aria-expanded={guideOpen} onClick={()=>{if(guideOpen)setVideoOpen(false);}}><CircleHelp size={15} aria-hidden="true" /><span>Cách lấy file JSON</span><ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="sync-json-guide-content">
          <p>Dùng <strong>Smart DRL Extension</strong> trên Chrome để xuất dữ liệu bạn đang xem thành file Schema 2.</p>
          <div className="sync-tutorial-video">
            <div className="sync-video-actions"><button type="button" className="sync-video-toggle" aria-expanded={videoOpen} aria-controls={`${guideId}-video`} onClick={()=>{setVideoError(false);setVideoOpen(value=>!value);}}>{videoOpen?<X size={16}/>:<Play size={16}/>}<span>{videoOpen?'Đóng video hướng dẫn':'Xem video hướng dẫn lấy file JSON'}</span></button><a className="sync-video-download" href="/tutorials/hcmus-json-guide.mp4" download="huong-dan-lay-file-json-hcmus.mp4"><Download size={14}/>Tải video</a></div>
            {videoOpen&&<div id={`${guideId}-video`} className="sync-video-player"><video ref={videoRef} src="/tutorials/hcmus-json-guide.mp4" poster="/tutorials/hcmus-json-guide.jpg" controls playsInline preload="metadata" aria-label="Video hướng dẫn xuất file JSON từ HCMUS" aria-describedby={`${guideId}-video-help`} onError={()=>setVideoError(true)}>Trình duyệt chưa hỗ trợ phát video. Hãy dùng nút Tải video.</video><p id={`${guideId}-video-help`}>{videoError?'Chưa phát được video. Bạn có thể tải file hoặc mở bản gốc.':'Bấm phát để xem. Menu ⋮ có tốc độ phát, tải xuống và hình trong hình nếu trình duyệt hỗ trợ.'}</p><a className="sync-video-original" href="https://drive.google.com/file/d/1Dkv6CNLLC1w9XgYQ3ZkHoR48X-Hqql2p/view" target="_blank" rel="noopener noreferrer">Bản gốc Google Drive<ArrowUpRight size={13}/></a></div>}
          </div>
          <a className="sync-extension-download" href="/api/extension/download" download="smart-drl-extension.zip"><Download size={14} aria-hidden="true" />Tải Smart DRL Extension (.zip)</a>
          <ol>
            <li>Cài Smart DRL Extension trên Chrome/Edge. Giải nén → mở <code>chrome://extensions</code> (Edge: <code>edge://extensions</code>) → bật <strong>Developer mode</strong> → <strong>Load unpacked</strong>.</li>
            <li>Tự đăng nhập <strong>HCMUS Portal</strong>, mở trang TKB hoặc điểm ĐRL. Bấm biểu tượng Extension → <strong>Quét trang</strong> → kiểm tra MSSV/học kỳ → <strong>Xuất hcmus_sync.json</strong>.</li>
            <li>Quay lại đây, kéo thả file vừa tải vào khung bên trên để tự động đồng bộ. Hoặc chọn <strong>Copy JSON</strong> rồi dán bên dưới.</li>
          </ol>
          <p className="sync-guide-privacy">Không nhập mật khẩu HCMUS tại đây. Giữ file JSON riêng tư; ô dán trống sau đồng bộ không có nghĩa là mất dữ liệu.</p>
        </div>
      </details>

      {msg && (
        <div role="status" aria-live="polite" className={`mt-3 rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
          msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : msg.type === "err" ? "bg-red-50 text-red-700" : "bg-ocean-soft text-ocean-deep"
        }`}>{msg.text}</div>
      )}

    </section>
  );
}
