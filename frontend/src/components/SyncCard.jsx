import WorkspaceStickerIcon from "./WorkspaceStickerIcon.jsx";
import { useEffect, useRef, useState, useId } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { FileJson, UploadCloud, Zap, Check, ArrowUpRight, CircleHelp, ChevronDown, Download } from "lucide-react";

/** Thẻ đồng bộ: textarea 90px (3-4 dòng) + kéo-thả file JSON + nút chạy. */
export default function SyncCard({ onSynced, syncStatus }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [msg, setMsg] = useState(null); // {type, text}
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);
  const [guideOpen,setGuideOpen]=useState(syncStatus?.count == null || syncStatus.count===0);
  const guideTouched=useRef(false);
  const guideId=useId(),guideRef=useRef(null),guideFrame=useRef(null);
  useEffect(()=>()=>cancelAnimationFrame(guideFrame.current),[]);
  const showGuide=()=>{guideTouched.current=true;setGuideOpen(true);cancelAnimationFrame(guideFrame.current);guideFrame.current=requestAnimationFrame(()=>{const node=guideRef.current;node?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]')?'instant':'smooth',block:'center'});node?.querySelector('summary')?.focus({preventScroll:true});});};
  useEffect(()=>{if(!guideTouched.current)setGuideOpen(syncStatus?.count == null || syncStatus.count===0);},[syncStatus?.count]);

  const run = async (payload) => {
    setBusy(true);
    setMsg({ type: "info", text: "Đang kiểm tra và đồng bộ…" });
    try {
      const r = await api.post("/sync", { payload });
      if (r.ok) {
        const res = r.result || {};
        setMsg({
          type: "ok",
          text: `OK, SV ${res.student_id} · ${res.semester} · ${res.n_progress ?? 0} tiến độ · ${res.n_timetable ?? 0} tiết TKB`,
        });
        toast("Đồng bộ dữ liệu thành công", "ok");
        setGuideOpen(false); guideTouched.current=true;
        onSynced?.();
      } else {
        setMsg({
          type: "err",
          text: "Thiếu trường dữ liệu: " + (r.errors || []).join(" · "),
        });
        toast("Thiếu trường dữ liệu trong JSON", "err");
      }
    } catch (e) {
      setMsg({ type: "err", text: e.message });
      toast(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      toast("Chỉ nhận file .json (hcmus_sync.json)", "err");
      return;
    }
    try {
      const t = await file.text();
      setText(t);
      run(JSON.parse(t)); // tự chạy NGAY, không cần bấm nút
    } catch (e) {
      toast("JSON lỗi: " + e.message, "err");
    }
  };

  const submitText = () => {
    try {
      run(JSON.parse(text));
    } catch (e) {
      setMsg({ type: "err", text: "JSON lỗi: " + e.message });
      toast("JSON không hợp lệ: " + e.message, "err");
    }
  };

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
        className={`sync-dropzone w-full ${dragging ? "is-dragging" : ""}`}
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); if (!busy) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault(); e.stopPropagation(); setDragging(false);
          if (!busy) onFile(e.dataTransfer.files?.[0]);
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
      <details ref={guideRef} id={guideId} className="sync-json-guide" open={guideOpen} onToggle={e=>setGuideOpen(e.currentTarget.open)}>
        <summary onClick={()=>{guideTouched.current=true;}}><CircleHelp size={15} aria-hidden="true" /><span>Cách lấy file JSON từ portal HCMUS?</span><ChevronDown size={14} aria-hidden="true" /></summary>
        <div className="sync-json-guide-content">
          <p>Dùng <strong>Smart DRL Extension</strong> trên Chrome để xuất dữ liệu bạn đang xem thành file Schema 2.</p>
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
