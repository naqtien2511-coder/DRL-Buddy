import {PLAN_DEFAULTS,planView} from "../components/pathwayPlan.mjs";
import {useRef} from "react";
import AnimatedDisclosure from "../components/AnimatedDisclosure.jsx";
import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import RouteExplanation from "../components/RouteExplanation.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import { Route, Wand2, Target, RotateCcw, Clock3, MapPin, SlidersHorizontal, ArrowRight, Info, Compass, CheckCircle2 } from "lucide-react";

const CAMPUSES = [["NVC","Nguyễn Văn Cừ"],["Linh Trung","ĐHQG / Linh Trung"]];
function slot(a){
 const start=new Date(String(a.start_time||'').replace(' ','T')),end=new Date(String(a.end_time||'').replace(' ','T'));
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime()))return `${a.start_time||'Chưa rõ giờ'} → ${a.end_time||'Chưa rõ giờ'}`;
 const date=d=>d.toLocaleDateString('vi-VN'),time=d=>d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
 return date(start)===date(end)?`${date(start)} · ${time(start)}–${time(end)}`:`${date(start)} ${time(start)} → ${date(end)} ${time(end)}`;
}
const fmt=value=>value==null?'Chưa rõ':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(value);

export default function Pathway({ onOpenSync, onOpenJourney, onPlanJourney }) {
  const toast = useToast();
  const [missingSchoolSchedule,setMissingSchoolSchedule]=useState(false);
  useEffect(()=>{let active=true;api.get('/schedule').then(r=>{if(active&&Array.isArray(r.items))setMissingSchoolSchedule(!r.items.some(i=>i.event_type!=='personal'&&Number(i.is_demo)!==1));}).catch(()=>{});return()=>{active=false;};},[]);
  const [p,setP]=useState({...PLAN_DEFAULTS});
  const [basis,setBasis]=useState('net'),[version,setVersion]=useState(0),[used,setUsed]=useState('');
  const resultAnchor=useRef(null);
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
      setR(res);setBasis('net');setVersion(v=>v+1);setUsed(JSON.stringify(p));
      toast(res.net_selection?.n?`Đã chọn ${res.net_selection.n} hoạt động vừa ngân sách`:"Chưa có lựa chọn vừa ngân sách. Xem giải thích bên dưới.",res.net_selection?.n?'ok':'warning');
    } catch (e) {
      setErr(e.message);
      toast(e.message, "err");
    } finally { setBusy(false); }
  };

  const view=planView(r,basis),net=r?.net_selection||{};
  useEffect(()=>{if(!version)return;const frame=requestAnimationFrame(()=>resultAnchor.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('[data-buddy-motion="off"]')?'instant':'smooth'}));return()=>cancelAnimationFrame(frame);},[version]);

  return (
    <div className="studio-page pathway-studio space-y-5">
      <PageHeader variant="pathway" title="Lộ trình tối ưu ĐRL" subtitle="Cân bằng điểm dự kiến, thời gian và công sức để chọn hoạt động phù hợp với bạn." icon={Route} />
      {onOpenJourney&&<div className="journey-crosslink"><span><MapPin size={17}/><span><b>Chọn hoạt động rồi, đi thế nào?</b><small>Lập thêm hành trình Nhà → Trường → Sự kiện, riêng với phương án điểm ĐRL.</small></span></span><button type="button" className="btn btn-ghost" onClick={onOpenJourney}>Lập hành trình<ArrowRight size={15}/></button></div>}
      {missingSchoolSchedule && <aside className="context-sync-note"><Info size={17} aria-hidden="true"/><p>Chưa có lịch học từ trường · <button type="button" onClick={onOpenSync}>Đồng bộ file JSON từ HCMUS →</button> để Buddy có dữ liệu tránh trùng giờ học.</p></aside>}
      <div className="studio-split">
        <section className="card studio-panel"><div className="studio-section-heading"><span className="studio-icon is-mint"><WorkspaceStickerIcon kind="settings"/></span><div><span className="studio-eyebrow">01 / THIẾT LẬP</span><h2>Lên kế hoạch theo cách của bạn</h2></div></div>
          <div className="studio-fields"><div className="grid gap-4 sm:grid-cols-2"><label className="fld">Ngân sách thời gian (phút)<input className="input" type="number" step="30" min="0" value={p.time_budget_minutes} onChange={num("time_budget_minutes")} /></label><label className="fld">Ngân sách công sức<input className="input" type="number" step="5" min="0" value={p.effort_budget} onChange={num("effort_budget")} /></label></div><details className="effort-help"><summary><Info size={14} aria-hidden="true" />Đơn vị công sức là gì?</summary><div className="effort-help-content"><p>Mỗi hoạt động có độ khó ước lượng từ <strong>1–5 đơn vị</strong>. Đây không phải số giờ hay điểm ĐRL.</p><p>Ví dụ: định hướng nghề nghiệp 1 · workshop 2 · tình nguyện 3 · cuộc thi 4 · hackathon/Olympic 5.</p><p>Ngân sách <strong>{p.effort_budget}</strong> giới hạn tổng công sức của tập lựa chọn theo chi phí (NET).</p></div></details><label className="fld">Cơ sở chính<select className="input" value={p.home_campus} onChange={e => setP({...p, home_campus:e.target.value})}>{CAMPUSES.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          <details className="studio-advanced"><summary><SlidersHorizontal size={15} />Trọng số chi phí nâng cao</summary><p>Mặc định: 100 phút = 1 điểm chi phí. Đây là đơn vị đánh đổi, không trừ điểm ĐRL thật.</p><div className="grid gap-3 sm:grid-cols-3">{[["lambda_time","Thời gian (điểm/phút)"],["lambda_distance","Di chuyển (điểm/phút)"],["lambda_difficulty","Công sức (điểm/đơn vị)"]].map(([key,label])=><label className="fld" key={key}>{label}<input className="input" type="number" step={key==='lambda_difficulty'?0.05:0.001} min="0" value={p[key]} onChange={num(key)} /></label>)}</div></details>
          <label className="studio-checkbox"><input type="checkbox" checked={p.include_past} onChange={e => setP({...p,include_past:e.target.checked})} />Bao gồm hoạt động đã qua hạn</label>
          {err && <div role="alert" className="studio-alert is-error">{err}</div>}
          <div className="studio-action-row"><button className="btn btn-primary flex-1" onClick={optimize} disabled={busy}><Wand2 size={17}/>{busy ? "Đang tính toán…" : "Tối ưu hóa"}<ArrowRight size={16}/></button><button className="btn btn-ghost" aria-label="Đặt lại tham số" disabled={busy} onClick={() => setP({...PLAN_DEFAULTS})}><RotateCcw size={17}/></button></div></div>
        </section>
        <aside className="card studio-panel studio-plan-preview"><span className="studio-eyebrow">GIỚI HẠN CỦA BẠN</span><h2>Một kế hoạch vừa sức</h2><div className="studio-budget"><Clock3 size={22}/><div><strong>{p.time_budget_minutes}</strong><span>phút dành cho hoạt động</span></div></div><div className="studio-budget"><Target size={22}/><div><strong>{p.effort_budget}</strong><span>đơn vị công sức</span></div></div><p className="studio-location"><MapPin size={16}/>{CAMPUSES.find(([v])=>v===p.home_campus)?.[1]||p.home_campus}</p><p className="studio-footnote"><Info size={16}/>Kết quả được tính từ dữ liệu hiện có. Điểm gợi ý không thay thế điểm chính thức.</p></aside>
      </div>
      {!r ? <section className="card studio-empty"><span className="studio-empty-icon"><WorkspaceStickerIcon kind="pathway"/></span><h2>Bạn muốn tham gia hoạt động nào?</h2><p>Chọn ngân sách rồi bấm Tối ưu hóa. Buddy sẽ lọc lịch và cân nhắc chi phí.</p></section> : <div ref={resultAnchor} className="pathway-results space-y-4" aria-busy={busy} key={version}>
        <div className="plan-result-toolbar"><div><span className="studio-eyebrow">02 / KẾT QUẢ</span><h2>Lộ trình của bạn</h2></div><div className="plan-basis-switch" role="group" aria-label="Cách chọn lộ trình"><button type="button" aria-pressed={basis==='net'} onClick={()=>setBasis('net')}>Vừa ngân sách <span>{net.activities?.length??0}</span></button><button type="button" aria-pressed={basis==='gross'} onClick={()=>setBasis('gross')}>Ưu tiên điểm <span>{r.route?.length??0}</span></button></div></div>
        {used!==JSON.stringify(p)&&<p className="plan-stale-note" role="status">Thông số đã đổi. Bấm Tối ưu hóa để tính lại.</p>}
        {view.count>0&&<SummaryStats label="Lộ trình đang xem" items={[
          {title:"Hoạt động trong lộ trình",sticker:"pathway",value:view.count,Icon:Route,tone:"sky"},
          {title:"Điểm tối đa dự kiến",sticker:"target",value:view.maxScore==null?'Chưa rõ':`${fmt(view.maxScore)}đ`,Icon:Target,tone:"mint"},
          {title:"Thời gian cần dành",sticker:"schedule",value:view.time==null?'Chưa rõ':`${fmt(view.time)} phút`,Icon:Clock3,tone:"violet"},
          {title:"Trùng lịch học đã loại",sticker:"schedule",value:view.excluded,Icon:Clock3,tone:"amber"},
        ]}/>}
        <section className="card studio-panel plan-route-panel"><div className="plan-reading-note"><Info size={17}/><p>{basis==='net'?'Trong ngân sách, không trùng lịch. Thuật toán tham lam, không bảo đảm tối ưu toàn cục.':'Chỉ ưu tiên tổng điểm và tránh trùng lịch. Phương án so sánh này không áp dụng ngân sách thời gian/công sức.'} {view.count>0&&'Điểm cần đủ điều kiện; thời gian gồm đệm và di chuyển.'}</p></div>
          <ol className="studio-timeline plan-animated-timeline">{view.route.map((a,i)=><li key={a.id??i} style={{'--plan-step':Math.min(i,8)}}><span className="studio-step-number">{i+1}</span><article><div className="studio-route-heading"><h3>{a.title}</h3><span className="studio-tag plan-score-tag">{a.score_max??a.scoring?.max??a.expected_score?`+${fmt(a.score_max??a.scoring?.max??a.expected_score)}đ`:'Chưa rõ điểm'}</span></div><p><Clock3 size={14}/>{slot(a)}</p><p><MapPin size={14}/>{[a.location,a.campus].filter(Boolean).join(' · ')||'Chưa rõ địa điểm'}</p><div className="studio-route-tags"><span>{[a.scoring?.part_number?`Phần ${a.scoring.part_number}`:a.criterion_code?.replace(/^TC_(\d+)$/,'Phần $1'),a.scoring?.criterion_number?`Tiêu chí ${a.scoring.criterion_number}`:null,a.scoring?.rule_code?`Mục ${a.scoring.rule_code}`:null].filter(Boolean).join(' · ')||'Chưa phân loại'}</span></div><RouteExplanation explanation={a.explanation}/>{onPlanJourney&&<button type="button" className="journey-text-button route-journey-action" onClick={()=>onPlanJourney(a)}><MapPin size={15}/>Lập hành trình đến đây<ArrowRight size={14}/></button>}</article></li>)}</ol>
          {!view.count&&<div className="studio-empty plan-empty-result"><Compass size={30}/><h3>{basis==='net'?'Chưa có lựa chọn vừa ngân sách':'Chưa có hoạt động đủ dữ kiện'}</h3><p>{basis==='net'?'Các hoạt động có thể vượt ngân sách, trùng lịch hoặc có chi phí lớn hơn điểm dự kiến. Đây là kết quả lọc, không phải lỗi hiển thị.':'Cần đủ thời gian, địa điểm và căn cứ quy đổi điểm. Xem các mục bị loại bên dưới.'}</p>{basis==='net'&&r.route?.length>0&&<button className="btn btn-ghost" onClick={()=>setBasis('gross')}>Xem phương án ưu tiên điểm ({r.route.length})<ArrowRight size={15}/></button>}</div>}
        </section>
        <AnimatedDisclosure className="card plan-method-details" summary={<><SlidersHorizontal size={16}/><span>Cách tính & hoạt động bị loại</span></>}>
          <p><b>GROSS</b> là điểm dự kiến. <b>NET = GROSS − chi phí</b>. Mặc định thời gian0,01 điểm/phút, di chuyển0,02 điểm/phút và công sức0,3 điểm/đơn vị. Có thể đổi ở thiết lập nâng cao.</p>
          <p>Phương án vừa ngân sách chọn {net.n??0} hoạt động; giá trị NET {fmt(net.total_net_value)}. Nếu không có hoạt động thỏa điều kiện, tổng bằng0. Chi phí là thang đánh đổi, không phải điểm bị trừ trong hồ sơ.</p>
          {(net.rejected_due_to_cost||[]).length>0&&<details><summary>{net.rejected_due_to_cost.length} hoạt động không được chọn theo chi phí</summary><ul>{net.rejected_due_to_cost.map(a=><li key={a.id}><b>{a.title}</b><span>{a.reasons?.join(' · ').replace(/TC_(\d+)/g,'Phần $1')}</span></li>)}</ul></details>}
          {(r.excluded_conflicts||[]).length>0&&<details><summary>{r.excluded_conflicts.length} hoạt động trùng lịch học</summary><ul>{r.excluded_conflicts.map((a,i)=><li key={a.id??i}><b>{a.title}</b><span>{a.reason} · {a.lesson}</span></li>)}</ul></details>}
          {(r.excluded_missing||[]).length>0&&<details><summary>{r.excluded_missing.length} hoạt động thiếu dữ kiện / không phù hợp</summary><ul>{r.excluded_missing.map((a,i)=><li key={a.id??i}><b>{a.title}</b><span>{a.reason}</span></li>)}</ul></details>}
        </AnimatedDisclosure>
      </div>}
    </div>
  );
}
