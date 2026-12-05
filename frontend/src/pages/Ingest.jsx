import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import ExtensionConnect from "../components/ExtensionConnect.jsx";
import MobileDisclosure from "../components/MobileDisclosure.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { Sparkles, Eraser, Camera, Settings2, ClipboardPaste, FileText, ScanLine, ArrowRight, CheckCircle2, Info, Link2 } from "lucide-react";

const LABEL_BADGES = {
  VERIFIED_DRL: "b-verified",
  POTENTIAL_DRL: "b-potential",
  EVENT_CANDIDATE: "b-candidate",
  INSUFFICIENT_INFO: "b-insuff",
  NOT_RELEVANT: "b-notrel",
};

export default function Ingest() {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [error, setError] = useState("");

  const [aiStatus,setAiStatus]=useState(null);
  useEffect(()=>{let active=true;api.get('/chat/config').then(v=>{if(active)setAiStatus(v);}).catch(()=>{});return()=>{active=false;};},[]);
  const hasAi=aiStatus?.ready && aiStatus?.mode!=='LOCAL_LOOKUP';

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const run = async () => {
    if (busy || ocrBusy) return;
    if (!text.trim()) {
      toast("Dán nội dung bài đăng để phân tích", "err");
      return;
    }
    setBusy(true); setError("");
    try {
      const r = await api.post("/ingest", {
        text: text.trim(),
        url: url.trim(),
      });
      setReport(r);
      toast(`Đã lưu bài đăng #${r.post_id} → hoạt động #${r.activity_id}`, "ok");
    } catch (e) {
      setError(e.message); toast(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  const doOcr = async (file) => {
    if (!file) return;
    setOcrBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api.upload("/ocr", fd);
      setText((t) => (t ? t + "\n" : "") + r.text);
      toast(`OCR xong (${r.ms}ms), ${r.engine}`, "ok");
    } catch (e) {
      toast("OCR lỗi: " + e.message, "err");
    } finally {
      setOcrBusy(false);
    }
  };

  const rep = report?.report || {};

  return (
    <div className="studio-page ingest-studio space-y-5">
      <PageHeader variant="ingest" title="Thu thập OSA" subtitle="Từ một bài đăng đến hoạt động có cấu trúc. Bạn cung cấp nội dung, Buddy hỗ trợ phân tích." icon={ClipboardPaste} />
      <MobileDisclosure label="Extension & nhập RSS / Atom"><ExtensionConnect compact /></MobileDisclosure>
      <div className="studio-split">
        <section className="card studio-panel" aria-labelledby="ingest-editor-title">
          <div className="studio-section-heading"><span className="studio-icon"><WorkspaceStickerIcon kind="ingest"/></span><div><span className="studio-eyebrow">01 / NỘI DUNG ĐẦU VÀO</span><h2 id="ingest-editor-title">Bài đăng của bạn</h2></div><span className="studio-tag">{hasAi ? "AI máy chủ" : "LOCAL"}</span></div>
          <div className="studio-fields">
            <label className="fld"><span className="flex items-center gap-2"><Link2 size={14} />Link bài đăng <small>(tùy chọn)</small></span><input className="input" placeholder="https://…" value={url} onChange={e => setUrl(e.target.value)} /></label>
            <label className="fld"><span>Nội dung bài đăng <span className="text-red-500">*</span></span><textarea className="input ingest-textarea" placeholder="Dán nội dung hoạt động từ OSA, khoa hoặc câu lạc bộ…" value={text} onChange={e => setText(e.target.value)} /></label>
            <div className="studio-editor-footer"><span>{text.length.toLocaleString("vi-VN")} ký tự</span><span>Ctrl / ⌘ + Enter để phân tích</span></div>
            <div className="studio-action-row"><label className={`btn btn-ghost cursor-pointer ${ocrBusy ? "opacity-60" : ""}`}><ScanLine size={16} />{ocrBusy ? "Đang đọc ảnh…" : "Lấy chữ từ ảnh"}<input type="file" aria-label="OCR từ ảnh" accept="image/*" disabled={ocrBusy || busy} className="hidden" onChange={e => { doOcr(e.target.files?.[0]); e.target.value = ""; }} /></label><button className="btn btn-ghost" disabled={busy || ocrBusy} onClick={() => { setText(""); setUrl(""); setReport(null); setError(""); }}><Eraser size={15} />Xóa nội dung</button></div>
            {error && <div role="alert" className="studio-alert is-error">{error}</div>}
            <button className="btn btn-primary studio-primary" onClick={run} disabled={busy || ocrBusy}><Sparkles size={17} />{busy ? "Đang phân tích và lưu…" : "Phân tích & lưu hoạt động"}<ArrowRight size={16} /></button>
          </div>
        </section>
        <aside className="studio-side space-y-4">
          <section className="card studio-panel"><div className="studio-section-heading"><span className="studio-icon is-mint"><WorkspaceStickerIcon kind="papers"/></span><div><span className="studio-eyebrow">BUDDY HỖ TRỢ</span><h2>Tách thông tin, bớt thao tác</h2></div></div><ol className="studio-steps">{[["Dán nội dung", "Giữ lại tên, thời gian, địa điểm và đơn vị tổ chức."],["Phân tích hoạt động", "Tách thông tin và gợi ý tiêu chí từ nội dung bạn cung cấp."],["Kiểm tra trong kho", "Hoạt động được lưu để bạn xem và cập nhật tiến độ."]].map(([t,n],i) => <li key={t}><span>{i+1}</span><div><h3>{t}</h3><p>{n}</p></div></li>)}</ol><p className="studio-footnote"><Info size={15} />{hasAi ? "AI được cấu hình trên máy chủ, không cần nhập API key." : "Đang dùng bộ phân tích Local. Cấu hình AI do quản trị viên quản lý trên máy chủ."}</p></section>
          <div className="studio-alert"><CheckCircle2 size={17} /><p>Điểm là dự kiến. Bạn vẫn cần đối chiếu quy chế và xác minh hoạt động.</p></div>
        </aside>
      </div>
      {report && <section className="card studio-panel" aria-live="polite"><div className="studio-section-heading"><span className="studio-icon is-mint"><CheckCircle2 size={21} /></span><div><span className="studio-eyebrow">02 / ĐÃ PHÂN TÍCH</span><h2>Kết quả phân tích</h2></div><span className={`badge ${LABEL_BADGES[rep.label] || "b-candidate"}`}>{({VERIFIED_DRL:"Đã xác minh ĐRL",POTENTIAL_DRL:"Có tiềm năng ĐRL",EVENT_CANDIDATE:"Ứng viên sự kiện",INSUFFICIENT_INFO:"Chưa đủ thông tin",NOT_RELEVANT:"Không phù hợp ĐRL"})[rep.label] || rep.label || "Chưa phân loại"}</span></div><h3 className="studio-result-title">{rep.title || "Chưa xác định tên hoạt động"}</h3><dl className="studio-facts">{[["Đơn vị tổ chức",rep.organizer],["Thời gian",[rep.start_time,rep.end_time].filter(Boolean).join(" → ")],["Địa điểm",[rep.location,rep.campus].filter(Boolean).join(" · ")],["Tiêu chí",rep.criterion_code],["Điểm dự kiến",`${rep.score_min ?? "?"}–${rep.score_max ?? "?"}`]].map(([t,v])=><div key={t}><dt>{t}</dt><dd>{v || "Chưa có thông tin"}</dd></div>)}</dl>{rep.is_relevant === false && <p className="studio-alert">Nội dung không phù hợp với hoạt động ĐRL.</p>}{rep.reasoning && <div className="studio-alert"><Info size={17}/><p>{rep.reasoning}</p></div>}<p className="studio-footnote">Bài đăng #{report.post_id} · Hoạt động #{report.activity_id} · Nguồn {rep.source_kind || "MANUAL"}</p></section>}
    </div>
  );
}
