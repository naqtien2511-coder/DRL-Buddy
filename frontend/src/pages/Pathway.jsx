import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import RouteExplanation from "../components/RouteExplanation.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import { Route, Wand2, Target, RotateCcw, Clock3, MapPin, SlidersHorizontal, ArrowRight, Info, Compass, CheckCircle2 } from "lucide-react";

const CAMPUSES = ["Nguyễn Văn Cừ", "Linh Trung"];

export default function Pathway({ onOpenSync }) {
  const toast = useToast();
  const [missingSchoolSchedule,setMissingSchoolSchedule]=useState(false);
  useEffect(()=>{let active=true;api.get('/schedule').then(r=>{if(active&&Array.isArray(r.items))setMissingSchoolSchedule(!r.items.some(i=>i.event_type!=='personal'&&Number(i.is_demo)!==1));}).catch(()=>{});return()=>{active=false;};},[]);
  const [p, setP] = useState({
    time_budget_minutes: 600,
    effort_budget: 40,
    lambda_time: 1.0,
    lambda_distance: 0.5,
    lambda_difficulty: 0.3,
    home_campus: "Nguyễn Văn Cừ",
    include_past: false,
  });
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const num = (k) => (e) => setP({ ...p, [k]: Number(e.target.value) });

  const optimize = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      const res = await api.post("/roadmap/optimize", {
        include_past: p.include_past,
        params: {
          time_budget_minutes: p.time_budget_minutes,
          effort_budget: p.effort_budget,
          lambda_time: p.lambda_time,
          lambda_distance: p.lambda_distance,
          lambda_difficulty: p.lambda_difficulty,
          home_campus: p.home_campus,
        },
      });
      setR(res);
      toast(`Tối ưu xong, ${res.net_selection?.n ?? 0} hoạt động chọn`, "ok");
    } catch (e) {
      setErr(e.message);
      toast(e.message, "err");
    } finally { setBusy(false); }
  };

  const cost = r?.cost_summary || {};
  const net = r?.net_selection || {};

  return (
    <div className="studio-page pathway-studio space-y-5">
      <PageHeader variant="pathway" title="Lộ trình tối ưu ĐRL" subtitle="Cân bằng điểm dự kiến, thời gian và công sức để chọn hoạt động phù hợp với bạn." icon={Route} />
      {missingSchoolSchedule && <aside className="context-sync-note"><Info size={17} aria-hidden="true"/><p>Chưa có lịch học từ trường · <button type="button" onClick={onOpenSync}>Đồng bộ file JSON từ HCMUS →</button> để Buddy có dữ liệu tránh trùng giờ học.</p></aside>}
      <div className="studio-split">
        <section className="card studio-panel"><div className="studio-section-heading"><span className="studio-icon is-mint"><WorkspaceStickerIcon kind="settings"/></span><div><span className="studio-eyebrow">01 / THIẾT LẬP</span><h2>Lên kế hoạch theo cách của bạn</h2></div></div>
          <div className="studio-fields"><div className="grid gap-4 sm:grid-cols-2"><label className="fld">Ngân sách thời gian (phút)<input className="input" type="number" step="30" min="0" value={p.time_budget_minutes} onChange={num("time_budget_minutes")} /></label><label className="fld">Ngân sách công sức<input className="input" type="number" step="5" min="0" value={p.effort_budget} onChange={num("effort_budget")} /></label></div><details className="effort-help"><summary><Info size={14} aria-hidden="true" />Đơn vị công sức là gì?</summary><div className="effort-help-content"><p>Mỗi hoạt động có độ khó ước lượng từ <strong>1–5 đơn vị</strong>. Đây không phải số giờ hay điểm ĐRL.</p><p>Ví dụ: định hướng nghề nghiệp 1 · workshop 2 · tình nguyện 3 · cuộc thi 4 · hackathon/Olympic 5.</p><p>Ngân sách <strong>{p.effort_budget}</strong> giới hạn tổng công sức của tập lựa chọn theo chi phí (NET).</p></div></details><label className="fld">Cơ sở chính<select className="input" value={p.home_campus} onChange={e => setP({...p, home_campus:e.target.value})}>{CAMPUSES.map(c=><option key={c}>{c}</option>)}</select></label>
          <details className="studio-advanced"><summary><SlidersHorizontal size={15} />Trọng số chi phí nâng cao</summary><p>Số lớn hơn làm tăng mức phạt của loại chi phí tương ứng.</p><div className="grid gap-3 sm:grid-cols-3">{[["lambda_time","λ thời gian"],["lambda_distance","λ khoảng cách"],["lambda_difficulty","λ độ khó"]].map(([key,label])=><label className="fld" key={key}>{label}<input className="input" type="number" step="0.1" min="0" value={p[key]} onChange={num(key)} /></label>)}</div></details>
          <label className="studio-checkbox"><input type="checkbox" checked={p.include_past} onChange={e => setP({...p,include_past:e.target.checked})} />Bao gồm hoạt động đã qua hạn</label>
          {err && <div role="alert" className="studio-alert is-error">{err}</div>}
          <div className="studio-action-row"><button className="btn btn-primary flex-1" onClick={optimize} disabled={busy}><Wand2 size={17}/>{busy ? "Đang tính toán…" : "Tối ưu hóa"}<ArrowRight size={16}/></button><button className="btn btn-ghost" aria-label="Đặt lại tham số" disabled={busy} onClick={() => setP({time_budget_minutes:600,effort_budget:40,lambda_time:1,lambda_distance:.5,lambda_difficulty:.3,home_campus:"Nguyễn Văn Cừ",include_past:false})}><RotateCcw size={17}/></button></div></div>
        </section>
        <aside className="card studio-panel studio-plan-preview"><span className="studio-eyebrow">GIỚI HẠN CỦA BẠN</span><h2>Một kế hoạch vừa sức</h2><div className="studio-budget"><Clock3 size={22}/><div><strong>{p.time_budget_minutes}</strong><span>phút dành cho hoạt động</span></div></div><div className="studio-budget"><Target size={22}/><div><strong>{p.effort_budget}</strong><span>đơn vị công sức</span></div></div><p className="studio-location"><MapPin size={16}/>{p.home_campus}</p><p className="studio-footnote"><Info size={16}/>Kết quả được tính từ dữ liệu hiện có. Điểm gợi ý không thay thế điểm chính thức.</p></aside>
      </div>
      {!r ? <section className="card studio-empty"><span className="studio-empty-icon"><WorkspaceStickerIcon kind="pathway"/></span><h2>Lộ trình bắt đầu từ lựa chọn của bạn</h2><p>Điều chỉnh ngân sách phía trên rồi bấm Tối ưu hóa để xem các hoạt động được chọn.</p></section> : <>
        <SummaryStats label="Kết quả tối ưu" items={[
          {title:"Được chọn theo NET", sticker:"pathway",value:net.n ?? 0,Icon:Route,tone:"sky"},
          {title:"Tổng điểm dự kiến (GROSS)", sticker:"target",value:Number(net.total_gross_score ?? 0).toFixed(1),Icon:Target,tone:"mint"},
          {title:"Giá trị sau chi phí (NET)", sticker:"chart",value:Number(net.total_net_value ?? 0).toFixed(2),Icon:Compass,tone:"violet"},
          {title:"Loại do trùng / xung đột", sticker:"schedule",value:(r.excluded_conflicts || []).length,Icon:Clock3,tone:"amber"},
        ]} />
        <section className="card studio-panel"><div className="studio-section-heading"><span className="studio-icon is-mint"><WorkspaceStickerIcon kind="pathway"/></span><div><span className="studio-eyebrow">02 / KẾT QUẢ</span><h2>Lộ trình gợi ý</h2></div><span className="studio-tag">{(r.route || []).length} hoạt động</span></div><div className="pathway-selection-context"><Info size={16} aria-hidden="true" /><div><strong>Phân biệt hai cách lựa chọn</strong><div>Danh sách dưới là lộ trình ưu tiên điểm (GROSS). Các chỉ số phía trên là tập lựa chọn theo chi phí (NET), nên số hoạt động có thể khác nhau. NET dùng phương pháp tham lam, không bảo đảm tối ưu toàn cục. Mở phần giải thích để xem từng chi phí và lý do loại theo NET.</div></div></div><ol className="studio-timeline">{(r.route || []).map((a,i)=><li key={a.id ?? i}><span className="studio-step-number">{i+1}</span><article><div className="studio-route-heading"><h3>{a.title}</h3><span className={`studio-tag ${a.net_value != null && Number(a.net_value) <= 0 ? "route-net-caution" : ""}`}>NET {a.net_value ?? "?"}</span></div><p><Clock3 size={14}/>{a.start_time || "Chưa rõ giờ bắt đầu"} → {a.end_time || "Chưa rõ giờ kết thúc"}</p><p><MapPin size={14}/>{[a.location,a.campus].filter(Boolean).join(" · ") || "Chưa rõ địa điểm"}</p><div className="studio-route-tags"><span>{a.criterion_code?.replace(/^TC_(\d+)$/, "Tiêu chí $1") || "Chưa có tiêu chí"}</span><span>Điểm dự kiến {a.expected_score ?? "?"}</span></div><RouteExplanation explanation={a.explanation} /></article></li>)}</ol>{!r.route?.length && <div className="studio-empty"><Compass size={30}/><h3>Chưa có hoạt động khả thi</h3><p>Thử tăng ngân sách hoặc điều chỉnh bộ lọc để tìm phương án khác.</p></div>}</section>
        {Object.keys(cost).length > 0 && <details className="card studio-panel studio-advanced"><summary><SlidersHorizontal size={16}/>Chi phí chi tiết</summary><dl className="studio-facts">{Object.entries(cost).map(([k,v])=><div key={k}><dt>{({total_time_minutes:"Tổng thời gian (phút)",total_effort:"Tổng công sức",total_cost_points:"Tổng điểm chi phí",total_distance_cost:"Chi phí khoảng cách",total_time_cost:"Chi phí thời gian",total_difficulty_cost:"Chi phí độ khó",gross_total_score:"Điểm dự kiến lộ trình GROSS",gross_total_score_min:"Cận dưới điểm dự kiến GROSS",gross_total_score_max:"Cận trên điểm dự kiến GROSS",gross_net_value:"Giá trị NET của lộ trình GROSS",gross_cost_points:"Chi phí lộ trình GROSS",gross_time_cost:"Thời gian lộ trình GROSS (phút)",net_total_score:"Điểm dự kiến tập NET",net_net_value:"Giá trị ròng tập NET",net_cost_points:"Chi phí tập NET",net_time_cost:"Thời gian tập NET (phút)",projected_total:"Tổng điểm dự phóng",target:"Mục tiêu",current:"Điểm hiện có"})[k] || k}</dt><dd>{typeof v === "number" ? v.toFixed(2) : String(v)}</dd></div>)}</dl></details>}
      </>}
    </div>
  );
}
