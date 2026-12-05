import { Activity, BadgeCheck, CalendarClock, CheckCircle2, ArrowRight } from "lucide-react";

const KPIS = [
  { key: "n_activities", label: "Hoạt động trong kho", Icon: Activity, tone: "sky", badge: "Trong kho" },
  { key: "n_completed", label: "Đã tham gia", Icon: CheckCircle2, tone: "teal", badge: "Tiến độ" },
  { key: "n_verified", label: "Đã xác minh", Icon: BadgeCheck, tone: "mint", badge: "Đã kiểm tra", note: "Hoạt động ĐRL" },
  { key: "n_schedule", label: "Tiết TKB tuần này", Icon: CalendarClock, tone: "rose", badge: "Lịch học", note: "Buổi học từ TKB đã lưu" },
];
export default function DashboardSummary({ stats = {}, weeklyClasses = null, onNavigate }) {
  const total = Number(stats.n_activities) || 0;
  return (
    <section className="dashboard-summary grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Tổng quan dữ liệu">
      {KPIS.map(({ key, label, Icon, tone, badge, note }) => {
        const part = key === "n_activities" ? Number(stats.n_verified) || 0 : Number(stats.n_completed) || 0;
        const hasBar = total > 0 && (key === "n_activities" || key === "n_completed");
        const percent = Math.max(0, Math.min(100, part / (total || 1) * 100));
        return <button type="button" key={key} data-stat={key} className={`card mockup-kpi kpi-${tone}`} onClick={() => onNavigate?.(key)} aria-label={`Mở ${label.toLowerCase()}`}>
          <span className="kpi-badge">{badge}<ArrowRight className="kpi-nav-arrow" size={13} strokeWidth={2} aria-hidden="true" /></span>
          <span className="kpi-icon" aria-hidden="true"><Icon size={23} strokeWidth={1.7} /></span>
          <div className="kpi-main"><div className="kpi-label">{label}</div><div className="summary-value">{key==='n_schedule'?(weeklyClasses??'—'):(stats[key]??'—')}{key==='n_schedule'&&weeklyClasses!==null&&<small className="summary-unit"> buổi</small>}</div></div>
          <div className="kpi-meta">
            {hasBar && <span className="kpi-mini-track" role="progressbar" aria-label={key === "n_activities" ? "Tỷ lệ hoạt động đã xác minh" : "Tỷ lệ hoạt động đã tham gia"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} aria-valuetext={`${part} trên ${total} hoạt động`}><i style={{ width: `${percent}%` }}><b /></i></span>}
            <span className="kpi-note">{key === "n_activities" ? `Đã xác minh: ${part}/${total}` : key === "n_completed" ? `Đã tham gia: ${part}/${total}` : key==="n_schedule"&&weeklyClasses===null?"Chưa tải được lịch tuần":note}</span>
          </div>
        </button>;
      })}
    </section>
  );
}
