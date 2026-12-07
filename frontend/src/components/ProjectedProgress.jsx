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
      <div className="forecast-heading forecast-heading-compact">
        <span className="forecast-main-icon" aria-hidden="true"><DashboardStickerIcon kind="allocation"/></span>
        <div className="forecast-heading-copy"><h2 id="forecast-title">Điểm dự kiến theo phần</h2><p>{fmt(count)} hoạt động · {activeGroups} phần có điểm</p></div>
        <span className="forecast-badge">Dự kiến</span>
      </div>
      {(number(totals.officer_bonus)>0||number(totals.declared_deductions)>0)&&<div className="forecast-adjustment-strip">
        {number(totals.officer_bonus)>0&&<article className="forecast-adjustment-tile is-credit" data-testid="officer-forecast"><span className="forecast-adjustment-sign">+</span><div><b>Cán bộ lớp <em>+{fmt(totals.officer_bonus)}đ</em></b><p>Mục 4.7 · tự khai, chờ duyệt</p></div></article>}
        {number(totals.declared_deductions)>0&&<article className="forecast-adjustment-tile is-debit" data-testid="deduction-forecast"><span className="forecast-adjustment-sign">−</span><div><b>Điểm trừ <em>{fmt(totals.declared_deductions)}đ</em></b><p>{totals.deduction_status==='not_included'?`Đã trừ ${fmt(totals.deductions)}đ vào dự kiến`:totals.deduction_status==='included'?'Đã tính trong điểm gốc · không trừ lại':'Chưa rõ đã tính · chưa áp dụng'}</p>
          {deductions.entries?.length>0&&<AnimatedDisclosure className="forecast-deduction-details" summary={<span>{deductions.entries.length} khoản đã khai</span>}><ul>{deductions.entries.map(entry=><li key={entry.code}><span><b>{entry.code}</b> {entry.title}{entry.code==='6.4'&&(entry.variant==='report'?' · thu hoạch':' · thiếu nội dung')}<small>{entry.count} × {entry.rate}đ</small></span><b>−{fmt(entry.points)}đ</b></li>)}</ul></AnimatedDisclosure>}
        </div></article>}
      </div>}
      {totals.discipline_note&&<p className="forecast-discipline-note">{totals.discipline_note}</p>}
      <details className="forecast-how"><summary><Info size={14}/>Cách tính & giới hạn</summary><div><p>Chỉ tính hoạt động đã tham gia và khai báo đã lưu. Không cộng vào điểm gốc.</p><p>Trần 5 phần: 30 / 20 / 25 / 25 / 30. Trừ vi phạm rồi giới hạn tổng 100 điểm.</p><p>Điểm theo quy chế, cần minh chứng và trường duyệt.</p>{unavailable>0&&<p>{fmt(unavailable)} dấu tham gia cũ không còn hoạt động trong Kho, không tính điểm.</p>}{verifiedOutsideParticipation>0&&<p>{fmt(verifiedOutsideParticipation)} hoạt động đã xác minh nhưng chưa tham gia.</p>}{count>0&&<p>Trong {fmt(count)} hoạt động: {fmt(verified)} đã xác minh · {fmt(count-verified)} chưa xác minh.</p>}</div></details>

      {allocation.groups.length>0&&<nav className="forecast-allocation" aria-label="Hoạt động theo phần"><span>Đã phân bổ:</span>{allocation.groups.map(item=><button type="button" key={item.code} onClick={()=>{
        const target=document.getElementById(`${detailId}-group-${item.index}`);
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||target?.closest('[data-buddy-motion="off"]');
        target?.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});target?.querySelector('summary')?.focus({preventScroll:true});
      }}>{/^TC_\d+$/.test(item.code)?item.code.replace('TC_','Phần '):'Chưa rõ tiêu chí'} · {item.count} hoạt động</button>)}</nav>}
      {allocation.consistent===false&&<p className="forecast-sync-warning" role="status">Phân bổ hiện có {allocation.sum} hoạt động, khác tổng {fmt(count)}. {onRefresh&&<button type="button" onClick={onRefresh}>Tải lại số liệu</button>}</p>}

      {number(totals.n_unresolved_scores)>0&&<p className="px-5 pt-3 text-xs text-muted">{totals.n_unresolved_scores} hoạt động đã tham gia chưa đủ căn cứ quy đổi; chưa cộng điểm cho các hoạt động này.</p>}
      <div className="forecast-breakdown">
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          <div className="forecast-legend" aria-label="Chú giải khoảng dự đoán"><span><i className="legend-solid" />Mức thấp</span><span><i className="legend-range" />Tối đa dự kiến</span></div>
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
                <span className="forecast-row-caption">{row.criterion_code?.replace(/^TC_(\d+)$/, "Phần $1") || "Chưa phân phần"} · {fmt(row.n_activities)} hoạt động</span>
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
