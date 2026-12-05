import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import { Cpu, FileCheck2, GitCompare, Play, ChartNoAxesCombined, Info, Tags, Table2, CheckCircle2, LoaderCircle } from "lucide-react";

function ConfusionTable({ m, labels }) {
  if (!m) return null;
  return (
    <div className="table-wrap studio-table-scroll" tabIndex={0} role="region" aria-label="Bảng dữ liệu đánh giá">
      <table>
        <thead>
          <tr>
            <th>Thực \ Dự đoán</th>
            {labels.map((l) => <th key={l}>{l}</th>)}
            <th>Số mẫu</th>
          </tr>
        </thead>
        <tbody>
          {labels.map((trueLabel, i) => (
            <tr key={trueLabel}>
              <td className="font-semibold">{trueLabel}</td>
              {labels.map((pred, j) => (
                <td key={pred} style={{backgroundColor: `rgba(14,165,233,${Math.min(.34, (Number(m[i]?.[j]) || 0) / Math.max(1,...m.flat().map(Number)) * .3 + .025)})`}} className={`tabular-nums ${i === j ? "font-bold text-ocean-deep" : "text-slate-500"}`}>
                  {m[i]?.[j] ?? 0}
                </td>
              ))}
              <td className="tabular-nums text-muted">
                {labels.reduce((s, _, j) => s + (m[i]?.[j] ?? 0), 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MetricsTable({ metrics, title, tone }) {
  const rows = Object.entries(metrics || {}).filter(([,v]) => v && typeof v === "object");
  if (!rows.length) return null;
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className={`grid h-7 w-7 place-items-center rounded-lg ${tone}`}>
          <GitCompare size={14} className="text-white" />
        </span>
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-muted">{title}</h3>
      </div>
      <div className="table-wrap studio-table-scroll" tabIndex={0} role="region" aria-label="Bảng dữ liệu đánh giá">
        <table>
          <thead>
            <tr><th>Nhãn</th><th>Precision</th><th>Recall</th><th>F1</th><th>Số mẫu</th></tr>
          </thead>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}>
                <td className="font-semibold">{k}</td>
                <td className="tabular-nums">{v.precision?.toFixed?.(3) ?? v.precision ?? "-"}</td>
                <td className="tabular-nums">{v.recall?.toFixed?.(3) ?? v.recall ?? "-"}</td>
                <td className="tabular-nums">{v["f1-score"]?.toFixed?.(3) ?? v["f1-score"] ?? "-"}</td>
                <td className="tabular-nums">{v.support ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ML() {
  const toast = useToast();
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await api.post("/ml/run");
      setR(res);
      toast(
        `ML accuracy ${res.metrics_ml?.accuracy?.toFixed?.(3)} vs baseline ${res.metrics_baseline?.accuracy?.toFixed?.(3)}`,
        "ok"
      );
    } catch (e) {
      setError(e.message); toast(e.message, "err");
    } finally { setBusy(false); }
  };

  const format = v => typeof v === "number" ? v.toFixed(3) : v ?? "Chưa có";
  const cv = Array.isArray(r?.cv_scores) && r.cv_scores.length ? r.cv_scores.reduce((a,b)=>a+b,0)/r.cv_scores.length : null;
  return (
    <div className="studio-page ml-studio space-y-5">
      <PageHeader variant="ml" title="Đánh giá ML" subtitle="So sánh mô hình TF-IDF + LinearSVC với bộ phân loại từ khóa, trên dữ liệu hiện có của hệ thống." icon={Cpu}/>
      <section className="card studio-panel ml-launch"><div className="studio-section-heading"><span className="studio-icon"><ChartNoAxesCombined size={24}/></span><div><span className="studio-eyebrow">THỬ NGHIỆM CÓ ĐỐI CHIẾU</span><h2>Hai phương pháp, cùng một bộ dữ liệu</h2><p>Chạy đánh giá để xem độ chính xác, F1 và phân bố dự đoán.</p></div></div><button className="btn btn-primary" onClick={run} disabled={busy}><span className="ml-run-icon" aria-hidden="true">{busy ? <LoaderCircle size={16} className="experience-spinner"/> : <Play size={16}/>}</span>{busy ? "Đang chạy benchmark…" : "Chạy benchmark"}</button></section>
      {error && <div role="alert" className="studio-alert is-error">{error}</div>}
      <section className="grid gap-4 sm:grid-cols-2" aria-label="So sánh phương pháp">{[["TF-IDF + LinearSVC","Mô hình học máy","Học đặc trưng văn bản từ tập huấn luyện, sau đó phân loại bài đăng.",Cpu,"metrics_ml"],["Baseline từ khóa","Mốc so sánh","Phân loại bằng sự xuất hiện của từ khóa, làm mốc đối chiếu cho mô hình.",Tags,"metrics_baseline"]].map(([name,label,desc,Icon,key])=><article key={key} className="card studio-panel ml-method"><div className="studio-section-heading"><span className={`studio-icon ${key === "metrics_baseline" ? "is-amber" : ""}`}><Icon size={22}/></span><div><span className="studio-eyebrow">{label}</span><h2>{name}</h2></div></div><p>{desc}</p>{r ? <dl className="ml-score-pair">{[["Accuracy",r[key]?.accuracy],["F1 macro",r[key]?.f1_macro]].map(([l,v])=><div key={l}><dt>{l}</dt><dd>{format(v)}</dd></div>)}</dl> : <div className={`ml-awaiting ${busy ? "is-computing" : ""}`}>{busy ? "Đang tính các chỉ số…" : "Chưa chạy đánh giá"}</div>}</article>)}</section>
      {busy && <div role="status" className="studio-alert"><Cpu size={18}/><p>Đang huấn luyện và đánh giá. Các thao tác chạy lại được tạm khóa để tránh gửi trùng.</p></div>}
      {!r && busy ? <section className="card ml-loading-preview" role="status" aria-label="Đang chuẩn bị kết quả đánh giá"><div><LoaderCircle size={18} className="experience-spinner"/><strong>Đang tính các chỉ số…</strong></div><div className="ml-skeleton" aria-hidden="true">{Array.from({length:3},(_,i)=><span key={i}><i/><i/><i/></span>)}</div><p>Kết quả sẽ xuất hiện khi hoàn tất. Bạn không cần bấm chạy lại.</p></section> : !r ? <section className="card studio-empty"><span className="studio-empty-icon"><WorkspaceStickerIcon kind="ml"/></span><h2>Chỉ hiển thị kết quả sau khi chạy</h2><p>Không có chỉ số minh họa. Kết quả bên dưới sẽ lấy trực tiếp từ lần đánh giá của bạn.</p><p className="ml-runtime-hint">Dự kiến vài giây với bộ dữ liệu nhỏ. Lần đầu chạy hoặc khi dữ liệu lớn có thể lâu hơn, tùy tài nguyên máy chủ.</p></section> : <>
        <SummaryStats label="Bộ dữ liệu đánh giá" items={[
          {title:"Mẫu huấn luyện", sticker:"ml",value:r.n_train,Icon:Cpu,tone:"sky"},
          {title:"Mẫu kiểm thử", sticker:"papers",value:r.n_test,Icon:FileCheck2,tone:"violet"},
          {title:"Nhãn phân loại", sticker:"layers",value:r.labels?.length ?? 0,Icon:Tags,tone:"mint"},
          {title:"F1 kiểm định chéo", sticker:"chart",value:format(cv),Icon:ChartNoAxesCombined,tone:"rose"},
        ]} />
        <p className="studio-alert"><Info size={17}/><span>Accuracy đo tỷ lệ dự đoán đúng. F1 macro cân bằng precision và recall giữa các nhãn. Các kết quả chỉ phản ánh bộ dữ liệu được dùng trong lần chạy này.</span></p>
        <section className="grid gap-5 xl:grid-cols-2" aria-label="Ma trận nhầm lẫn">{[["Mô hình ML",r.confusion_ml],["Baseline từ khóa",r.confusion_baseline]].map(([title,m])=><div className="card overflow-hidden" key={title}><div className="studio-table-heading"><Table2 size={18}/><div><h2>Ma trận nhầm lẫn</h2><p>{title} · Hàng: nhãn thực, cột: dự đoán</p></div></div><ConfusionTable m={m} labels={r.labels || []}/></div>)}</section>
        <MetricsTable metrics={r.report_ml} title="Báo cáo chi tiết / ML" tone="bg-ocean"/><MetricsTable metrics={r.report_baseline} title="Báo cáo chi tiết / Baseline" tone="bg-slate-500"/>
        {!!r.top_features?.length && <section className="card studio-panel"><div className="studio-section-heading"><span className="studio-icon"><Tags size={20}/></span><div><span className="studio-eyebrow">ĐẶC TRƯNG VĂN BẢN</span><h2>Từ khóa nổi bật (TF-IDF)</h2></div></div><div className="studio-feature-tags">{r.top_features.map((f,i)=><span key={i}>{Array.isArray(f) ? f[0] : typeof f === "object" ? JSON.stringify(f) : f}{Array.isArray(f) && f[1]!=null ? ` · ${Number(f[1]).toFixed(2)}` : ""}</span>)}</div></section>}
      </>}
    </div>
  );
}
