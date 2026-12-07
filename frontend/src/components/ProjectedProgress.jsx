import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, BookOpen, Check, HeartHandshake, Info, ShieldCheck, Sparkles, Trophy, Users } from "lucide-react";

import AnimatedDisclosure from "./AnimatedDisclosure.jsx";
import DashboardStickerIcon from "./DashboardStickerIcon.jsx";

import {forecastAllocation} from "./forecastAllocation.mjs";

const GROUPS = {
  TC_1: { title: "Học tập & nghiên cứu", Icon: BookOpen, color: "#0ea5e9" },
  TC_2: { title: "Chấp hành nội quy", Icon: ShieldCheck, color: "#8b5cf6" },
  TC_3: { title: "Hoạt động & phong trào", Icon: HeartHandshake, color: "#10b981" },
  TC_4: { title: "Trách nhiệm cộng đồng", Icon: Users, color: "#f59e0b" },
  TC_5: { title: "Khuyến khích cộng thêm", Icon: Trophy, color: "#ec4899" },
};
const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const fmt = value => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(number(value));
const range = (min, max) => number(min) === number(max) ? fmt(min) : `${fmt(min)}–${fmt(max)}`;
const remainingRange = (min, max) => min === max ? fmt(min) : `${fmt(min)} đến ${fmt(max)}`;
const percent = (value, cap) => Math.min(100, Math.max(0, number(value) / cap * 100));

export default function ProjectedProgress({ rows = [], totals = {}, deductions = {}, participationStats = {}, overflow = [], onExplore, onRefresh }) {
  const detailId = useId();
  const [expanded, setExpanded] = useState({});
  const animations = useRef(new Map());
  useEffect(() => () => { animations.current.forEach(animation => animation.cancel()); animations.current.clear(); }, []);
  const toggleGroup = (event, index) => {
    event.preventDefault();
    const group = event.currentTarget.closest(".forecast-group");
    const details = group.querySelector("details");
    const opening = details.dataset.targetOpen !== "true";
    details.dataset.targetOpen = String(opening);
    setExpanded(current => ({ ...current, [index]: opening }));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || group.closest('[data-buddy-motion="off"]');
    const from = details.getBoundingClientRect().height;
    animations.current.get(details)?.cancel();
    animations.current.delete(details);
    details.style.height = "";
    details.style.overflow = "";
    if (reduced || !details.animate) { details.open = opening; return; }
    // Keep native details open during collapse so its content can animate out.
    details.open = true;
    const to = opening ? details.getBoundingClientRect().height : details.querySelector("summary").getBoundingClientRect().height;
    details.style.overflow = "hidden";
    const animation = details.animate([{ height: `${from}px`, opacity: 1 }, { height: `${to}px`, opacity: 1 }], { duration: 280, easing: "cubic-bezier(.22,.8,.25,1)" });
    animations.current.set(details, animation);
    animation.onfinish = () => {
      if (animations.current.get(details) !== animation) return;
      details.open = opening;
      details.style.height = "";
      details.style.overflow = "";
      animations.current.delete(details);
    };
    const icon = group.querySelector(".forecast-group-icon svg");
    icon?.getAnimations().forEach(active => active.cancel());
    icon?.animate([
      { transform: "scale(1) rotate(0deg)" },
      { transform: "scale(.88) rotate(-8deg)", offset: .22 },
      { transform: "scale(1.17) rotate(7deg)", offset: .58 },
      { transform: "scale(1) rotate(0deg)" },
    ], { duration: 420, easing: "cubic-bezier(.22,.8,.25,1)" });
  };
  const allocation = forecastAllocation(rows, totals.n_activities);
  const count = number(totals.n_activities);
  const verified = Math.min(count, Math.max(0, number(participationStats.n_completed_verified)));
  const verifiedOutsideParticipation = Math.max(0, number(participationStats.n_verified) - verified);
  const unavailable = Math.max(0, number(participationStats.n_completed_unavailable));
  const activeGroups = new Set(rows.filter(r => number(r.pred_max) > 0).map(r => r.criterion_code)).size;
  return (
    <section className="forecast card overflow-hidden" aria-labelledby="forecast-title">
      <div className="forecast-heading">
        <div className="flex items-center gap-3">
          <span className="forecast-main-icon" aria-hidden="true"><DashboardStickerIcon kind="allocation"/></span>
          <div className="forecast-heading-copy"><div className="forecast-title-line"><h2 id="forecast-title" className="text-base font-extrabold text-ink sm:text-lg">Phân bổ điểm theo tiêu chí</h2>{(unavailable > 0 || verifiedOutsideParticipation > 0) && <details className="forecast-info" onKeyDown={event => { if (event.key === "Escape") { event.currentTarget.open = false; event.stopPropagation(); } }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}><summary aria-label="Giải thích số liệu tham gia và xác minh"><Info size={16} aria-hidden="true" /></summary><div className="forecast-info-panel" role="note">{verifiedOutsideParticipation > 0 && <p className="forecast-verification-context">Kho có {fmt(participationStats.n_verified)} hoạt động đã xác minh; {verifiedOutsideParticipation === 1 ? "hoạt động này chưa được đánh dấu tham gia" : `${fmt(verifiedOutsideParticipation)} hoạt động trong số đó chưa được đánh dấu tham gia`}. Số đã xác minh bên dưới tiêu đề chỉ tính trong nhóm đã tham gia.</p>}{unavailable > 0 && <p className={verifiedOutsideParticipation > 0 ? "mt-2" : undefined}>Có {fmt(unavailable)} dấu tham gia cũ gắn với hoạt động không còn trong Kho. Các dấu này được giữ trong lịch sử, nhưng không tính vào số hoạt động và điểm dự kiến hiện tại.</p>}</div></details>}</div><p className="mt-1 text-xs leading-relaxed text-muted">{fmt(count)} hoạt động đã tham gia · {activeGroups} nhóm có tiến độ</p>{count > 0 && <p className="forecast-participation-note">Trong {fmt(count)} hoạt động đã tham gia: {fmt(verified)} đã xác minh · {fmt(count - verified)} chưa xác minh.</p>}</div>
        </div>
        <span className="forecast-badge"><Sparkles size={12} aria-hidden="true" /> Dự đoán</span>
      </div>

      {allocation.groups.length>0&&<nav className="forecast-allocation" aria-label="Hoạt động theo tiêu chí"><span>Đã phân bổ:</span>{allocation.groups.map(item=><button type="button" key={item.code} onClick={()=>{
        const target=document.getElementById(`${detailId}-group-${item.index}`);
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||target?.closest('[data-buddy-motion="off"]');
        target?.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});target?.querySelector('summary')?.focus({preventScroll:true});
      }}>{/^TC_\d+$/.test(item.code)?item.code.replace('TC_','Nhóm '):'Chưa rõ tiêu chí'} · {item.count} hoạt động</button>)}</nav>}
      {allocation.consistent===false&&<p className="forecast-sync-warning" role="status">Phân bổ hiện có {allocation.sum} hoạt động, khác tổng {fmt(count)}. {onRefresh&&<button type="button" onClick={onRefresh}>Tải lại số liệu</button>}</p>}

      <p className="px-5 pt-3 text-xs leading-relaxed text-muted">Trần nhóm: 30 / 20 / 25 / 25 / 30 · tổng tối đa 100 điểm.</p>
      {number(totals.officer_bonus)>0&&<p className="px-5 pt-3 text-xs leading-relaxed text-muted" data-testid="officer-forecast">Gồm +10 điểm dự kiến nhóm 4, mục 4.7 từ khai báo cán sự lớp; áp dụng trần nhóm 25. Chưa được trường xác nhận, không cộng vào điểm đã đồng bộ.</p>}
      {(number(totals.declared_deductions)>0)&&<div className="forecast-deductions" data-testid="deduction-forecast"><span className="forecast-deduction-mark">−</span><div><b>{number(totals.deductions)>0?`Đã trừ ${fmt(totals.deductions)}đ tự khai`:`${fmt(totals.declared_deductions)}đ điểm trừ chưa áp dụng`}</b><p>{totals.deduction_status==='not_included'?'Trừ sau trần nhóm, trước trần tổng 100. Chưa được trường xác nhận.':totals.deduction_status==='included'?'Đã có trong dữ liệu, không trừ lại.':'Chưa rõ đã tính hay chưa; cần xác nhận trong Hồ sơ.'}</p>{totals.discipline_note&&<p>{totals.discipline_note}</p>}{deductions.entries?.length>0&&<AnimatedDisclosure className="forecast-deduction-details" summary={<span>Xem {deductions.entries.length} mục đã khai</span>}><ul>{deductions.entries.map(entry=><li key={entry.code}><span><b>{entry.code}</b> {entry.title}{entry.code==='6.4'&&(entry.variant==='report'?' · bài thu hoạch':' · thiếu nội dung')}<small>{entry.count} × {entry.rate}đ</small></span><b>−{fmt(entry.points)}đ</b></li>)}</ul></AnimatedDisclosure>}</div></div>}
      {number(totals.n_unresolved_scores)>0&&<p className="px-5 pt-3 text-xs text-muted">{totals.n_unresolved_scores} hoạt động đã tham gia chưa đủ căn cứ quy đổi; chưa cộng điểm cho các hoạt động này.</p>}
      <div className="forecast-breakdown">
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          <div className="forecast-legend" aria-label="Chú giải khoảng dự đoán"><span><i className="legend-solid" />Mức thấp</span><span><i className="legend-range" />Khoảng ước tính</span></div>
        </div>
        <div className="space-y-2.5">
          {rows.map((row, index) => {
            const group = GROUPS[row.criterion_code] || { title: row.name || row.criterion_code || "Chưa rõ tiêu chí", Icon: BookOpen, color: "#64748b" };
            const Icon = group.Icon;
            const max = number(row.max_score), low = Math.max(0, number(row.pred_min)), high = Math.max(low, number(row.pred_max));
            const title = GROUPS[row.criterion_code] ? group.title : (row.name || group.title);
            return (
              <div id={`${detailId}-group-${index}`} className="forecast-group" data-criterion={row.criterion_code} data-activity-count={row.n_activities} data-expanded={!!expanded[index]} style={{ "--group-color": group.color }} key={`${row.criterion_code}-${index}`}><details className={`forecast-row ${row.filled ? "filled" : ""}`}>
                <summary className="forecast-row-summary" onClick={event => toggleGroup(event, index)} aria-expanded={!!expanded[index]} aria-controls={`${detailId}-${index}`}>
                  <span className="forecast-group-icon" aria-hidden="true"><Icon size={19} /></span>
                  <span className="forecast-row-main">
                    <span className="forecast-row-top"><span className="forecast-group-name">{title}</span><span className="forecast-group-score">{row.filled && <Check size={13} aria-label="Đã đạt trần" />}<b>{range(low, high)}</b><small>{max > 0 ? `/ ${fmt(max)}` : "điểm"}</small></span></span>
                    {max > 0 ? <span className="forecast-meter" role="meter" aria-label={`Điểm dự đoán ${title}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(low, max)} aria-valuetext={`Dự đoán ${range(low, high)} trên ${fmt(max)} điểm`}><span className="forecast-meter-range" style={{ width: `${percent(high, max)}%` }} /><span className="forecast-meter-solid" style={{ width: `${percent(low, max)}%` }} /></span> : <span className="mt-1.5 block text-[11px] text-muted">Chưa có mức trần trong danh mục</span>}

                  </span>
                </summary>
                <div id={`${detailId}-${index}`} className="forecast-row-detail"><p className="font-semibold text-ink">{row.name || title}</p>{row.officer_bonus>0&&<p className="mt-2 text-xs text-muted">Mục 4.7: +10 dự kiến theo tự khai (trước trần nhóm), không phải một hoạt động.</p>}<p className="mt-1.5 text-xs leading-relaxed text-muted">{row.filled ? "Nhóm này đã đạt mức điểm dự đoán tối đa." : max > 0 ? `Còn khoảng ${remainingRange(Math.max(0, max - high), Math.max(0, max - low))} điểm so với trần nhóm, tùy điểm được duyệt.` : "Chưa xác định giới hạn điểm. Cần đối chiếu và gán đúng tiêu chí."}</p></div>
              </details>
              <div className="forecast-row-footer">
                <span className="forecast-row-caption">{row.criterion_code?.replace(/^TC_(\d+)$/, "Nhóm $1") || "Chưa phân nhóm"} · {fmt(row.n_activities)} hoạt động</span>
                <div className="forecast-row-actions">
                  {onExplore && row.criterion_code && <button type="button" className="forecast-quick-explore" onClick={() => onExplore(row.criterion_code)} aria-label={`Tìm hoạt động cho ${title}`}>Tìm hoạt động +</button>}
                  <button type="button" className="forecast-detail-hint" aria-expanded={!!expanded[index]} aria-controls={`${detailId}-${index}`} aria-label={`${expanded[index] ? "Thu gọn" : "Xem thêm"}: ${title}`} onClick={event => toggleGroup(event, index)}>{expanded[index] ? "Thu gọn" : "Xem thêm"} <ChevronDown size={14} aria-hidden="true" /></button>
                </div>
              </div>
              </div>
            );
          })}
        </div>
        {count === 0 && !number(totals.officer_bonus) && !number(totals.deductions) && <div className="forecast-empty"><p className="text-sm font-bold text-ink">Bắt đầu từ hoạt động đầu tiên</p><p className="mt-1 text-xs leading-relaxed text-muted">Đánh dấu “Đã tham gia” trong Kho hoạt động để cập nhật dự đoán theo từng nhóm.</p>{onExplore && <button className="forecast-explore" onClick={() => onExplore()}>Mở Kho hoạt động <ArrowUpRight size={15} /></button>}</div>}
        {overflow.length > 0 && <p className="mt-4 text-xs leading-relaxed text-muted">{overflow.length} nhóm có điểm vượt trần; dự đoán hiển thị đã được giới hạn theo mức tối đa của nhóm.</p>}
      </div>
      <div className="forecast-disclaimer"><Info size={15} className="shrink-0" /><p>Đây là khoảng điểm ước tính, không phải điểm chính thức. Kết quả phụ thuộc minh chứng và phê duyệt của nhà trường.</p></div>
    </section>
  );
}
