import WorkspaceStickerIcon from "./WorkspaceStickerIcon.jsx";
import { useEffect, useRef, useState, useId } from "react";
import {importSyncJson} from "../services/syncImport.js";
import useSyncBusy from "./useSyncBusy.js";
import {carriesFiles} from "./useGlobalFileDrop.js";
import { useToast } from "../context/ToastContext.jsx";
import { FileJson, UploadCloud, Zap, Check, ArrowUpRight, CircleHelp, ChevronDown, Download, Play, X } from "lucide-react";

/** Thẻ đồng bộ: textarea 90px (3-4 dòng) + kéo-thả file JSON + nút chạy. */
export default function SyncCard({ onSynced, syncStatus }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState(null); // {type, text}
  const busy=useSyncBusy();
  const fileRef = useRef(null);
  const [videoOpen,setVideoOpen]=useState(false);
  const [guideOpen,setGuideOpen]=useState(syncStatus?.count == null || syncStatus.count===0);
  const guideTouched=useRef(false);
  const guideId=useId(),guideRef=useRef(null),guideFrame=useRef(null);
  useEffect(()=>()=>cancelAnimationFrame(guideFrame.current),[]);
  const showGuide=()=>{guideTouched.current=true;setGuideOpen(true);cancelAnimationFrame(guideFrame.current);guideFrame.current=requestAnimationFrame(()=>{const node=guideRef.current;node?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]')?'instant':'smooth',block:'center'});node?.querySelector('summary')?.focus({preventScroll:true});});};
  useEffect(()=>{if(!guideTouched.current)setGuideOpen(syncStatus?.count == null || syncStatus.count===0);},[syncStatus?.count]);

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
        setGuideOpen(false);guideTouched.current=true;onSynced?.();
      }else{
        setMsg({type:"err",text:"Thiếu trường dữ liệu: "+(r.errors||[]).join(" · ")});
        toast("Thiếu trường dữ liệu trong JSON","err");
      }
    }catch(error){setMsg({type:"err",text:error.message});toast(error.message,"err");}
  };
  const onFile=file=>{if(file)void run({file});};
  const submitText=()=>void run({text});

  return (
    <section className="card sync-card workspace-card overflow-hidden p-5 sm:p-6" aria-labelledby="sync-title">
      <header className="workspace-heading">
        <span className="workspace-icon sync-icon"><WorkspaceStickerIcon kind="papers"/></span>
        <div>
          <h2 id="sync-title">KẾT NỐI DỮ LIỆU HCMUS</h2>
          <p>Mang tiến độ của bạn về một nơi.</p>
        </div>
      </header>

      <div className="sync-format-row"><span>hcmus_sync_*.json</span><div className="sync-format-badges"><span className="workspace-chip">Schema 2</span><button type="button" className="sync-guide-quick" aria-controls={guideId} aria-expanded={guideOpen} onClick={showGuide}><CircleHelp size={14}/>Cách lấy file?</button></div></div>

      <button
        type="button"
        className="sync-dropzone w-full"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => { if (!carriesFiles(e)) return; e.preventDefault(); e.stopPropagation(); }}
        onDrop={e => {
          if (!carriesFiles(e)) return;
          e.preventDefault(); e.stopPropagation();
          const files=Array.from(e.dataTransfer.files||[]);
          if(files.length>1){toast("Mỗi lần chỉ thả một file JSON nhé.","err");return;}
          if (!busy) onFile(files[0]);
        }}
      >
        <svg className="sync-dashed-outline" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" rx="17" /></svg>
        <span className="sync-upload-icon"><UploadCloud size={30} strokeWidth={1.6} aria-hidden="true" /></span>
        <strong>{busy ? "Đang đồng bộ dữ liệu…" : "Thả file JSON vào đây"}</strong>
        <span className="sync-drop-hint">hoặc chọn từ máy tính của bạn</span>
        <span className="sync-file-action">Chọn file JSON <ArrowUpRight size={14} aria-hidden="true" /></span>
      </button>
      <input
        ref={fileRef} type="file" accept=".json,application/json" className="hidden"
        aria-label="Chọn tệp dữ liệu JSON"
        onChange={e => { onFile(e.target.files?.[0]); e.target.value = ""; }}
      />
      <div className="sync-auto-note"><Check size={14} aria-hidden="true" /> Chọn hoặc thả file là tự động đồng bộ</div>
      <details ref={guideRef} id={guideId} className="sync-json-guide" open={guideOpen} onToggle={e=>{setGuideOpen(e.currentTarget.open);if(!e.currentTarget.open)setVideoOpen(false);}}>
        <summary onClick={()=>{guideTouched.current=true;if(guideOpen)setVideoOpen(false);}}><CircleHelp size={15} aria-hidden="true" /><span>Cách lấy file JSON từ portal HCMUS?</span><ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="sync-json-guide-content">
          <p>Dùng <strong>Smart DRL Extension</strong> trên Chrome để xuất dữ liệu bạn đang xem thành file Schema 2.</p>
          <div className="sync-tutorial-video">
            <div className="sync-video-actions"><button type="button" className="sync-video-toggle" aria-expanded={videoOpen} aria-controls={`${guideId}-video`} onClick={()=>setVideoOpen(value=>!value)}>{videoOpen?<X size={16}/>:<Play size={16}/>}<span>{videoOpen?'Đóng video hướng dẫn':'Xem video hướng dẫn lấy file JSON'}</span></button><a href="https://drive.google.com/file/d/1Dkv6CNLLC1w9XgYQ3ZkHoR48X-Hqql2p/view" target="_blank" rel="noopener noreferrer">Mở riêng<ArrowUpRight size={13}/></a></div>
            {videoOpen&&<div id={`${guideId}-video`} className="sync-video-player"><iframe src="https://drive.google.com/file/d/1Dkv6CNLLC1w9XgYQ3ZkHoR48X-Hqql2p/preview" title="Video hướng dẫn xuất file JSON từ HCMUS" allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="no-referrer"/><p>Video phát từ Google Drive. Nếu không tải được, chọn “Mở riêng”.</p></div>}
          </div>
          <a className="sync-extension-download" href="/api/extension/download" download="smart-drl-extension.zip"><Download size={14} aria-hidden="true" />Tải Smart DRL Extension (.zip)</a>
          <ol>
            <li>Cài Smart DRL Extension trên Chrome/Edge. Giải nén → mở <code>chrome://extensions</code> (Edge: <code>edge://extensions</code>) → bật <strong>Developer mode</strong> → <strong>Load unpacked</strong>.</li>
            <li>Tự đăng nhập <strong>HCMUS Portal</strong>, mở trang TKB hoặc điểm ĐRL. Bấm biểu tượng Extension → <strong>Quét trang</strong> → kiểm tra MSSV/học kỳ → <strong>Xuất hcmus_sync.json</strong>.</li>
            <li>Quay lại đây, kéo thả file vừa tải vào khung bên trên để tự động đồng bộ. Hoặc chọn <strong>Copy JSON</strong> rồi dán bên dưới.</li>
          </ol>
          <p className="sync-guide-privacy">Bạn tự đăng nhập trên cổng trường; không nhập mật khẩu HCMUS vào ĐRL Buddy. File có dữ liệu cá nhân, chỉ dùng trên thiết bị tin cậy. Dữ liệu nhập hiện lưu chung trên máy chủ.</p>
        </div>
      </details>

      <div className="sync-divider"><span>hoặc dán nội dung JSON</span></div>
      <label className="sr-only" htmlFor="sync-json">Nội dung JSON</label>
      <div className="sync-editor">
        <div className="sync-editor-heading"><span className="flex items-center gap-1.5"><FileJson size={12} aria-hidden="true" /> JSON</span><span>Dán dữ liệu bên dưới</span></div>
        <textarea
          id="sync-json"
          className="input font-mono text-[12px]"
          placeholder={'{\n  "sync_source": "hcmus",\n  "student_profile": { ... }\n}'}
          value={text} spellCheck={false} onChange={e => setText(e.target.value)}
        />
      </div>
      <button className="btn btn-primary sync-submit mt-3 w-full" onClick={submitText} disabled={busy || !text.trim()}>
        <Zap size={15} /> {busy ? "Đang đồng bộ…" : "Đồng bộ nội dung JSON"}
      </button>
      {msg && (
        <div role="status" aria-live="polite" className={`mt-3 rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
          msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : msg.type === "err" ? "bg-red-50 text-red-700" : "bg-ocean-soft text-ocean-deep"
        }`}>{msg.text}</div>
      )}
      <p className="workspace-note mt-4">Sử dụng file JSON đã xuất từ HCMUS để giữ dữ liệu đúng với hồ sơ của bạn.</p>
    </section>
  );
}
