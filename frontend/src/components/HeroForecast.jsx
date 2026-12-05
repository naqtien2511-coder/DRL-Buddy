import DashboardStickerIcon from "./DashboardStickerIcon.jsx";

const numeric = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const fmt = value => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(numeric(value));

/** Same estimate as the detailed forecast, never added to the student's saved score. */
export default function HeroForecast({ totals = {}, onViewDetails }) {
  const cap = numeric(totals.max_score);
  const low = numeric(totals.min), high = numeric(totals.max);
  const level = cap > 0 ? Math.max(0, Math.min(100, high / cap * 100)) : 0;
  const lowLevel = cap > 0 ? Math.max(0, Math.min(100, low / cap * 100)) : 0;
  const value = low === high ? fmt(low) : `${fmt(low)}–${fmt(high)}`;
  return <a href="#dashboard-progress" onClick={onViewDetails} className={`hero-forecast forecast-summary-card ${low !== high ? "is-range" : ""}`} style={{ "--hero-score-size": value.length > 7 ? "18px" : value.length > 5 ? "22px" : "26px" }} aria-label={`Xem chi tiết điểm dự kiến: ${value}${cap > 0 ? ` trên ${fmt(cap)} điểm` : ' điểm'}. Vòng tròn theo mức ước tính cao nhất, không phải điểm chính thức.`}>
    <span className="hero-forecast-label"><DashboardStickerIcon kind="forecast"/>Điểm dự kiến</span>
    <span className="hero-forecast-dial">
      <svg viewBox="0 0 128 128" aria-hidden="true"><circle className="hero-ring-track" cx="64" cy="64" r="54" /><circle className="hero-ring-fill" cx="64" cy="64" r="54" pathLength="100" strokeDasharray={`${level} 100`} style={{ opacity: level > 0 ? 1 : 0 }} /><circle className="hero-ring-low" cx="64" cy="64" r="54" pathLength="100" strokeDasharray={`${lowLevel} 100`} style={{opacity:lowLevel>0?1:0}}/></svg>
      <span className="hero-forecast-value"><strong style={low === high && value.length > 5 ? { fontSize: 22 } : undefined}>{value}</strong><span>{cap > 0 ? `/ ${fmt(cap)} điểm` : 'điểm'}</span></span>
    </span>
    <span className="forecast-summary-note">Điểm ước tính tạm thời</span>
    <span className="forecast-summary-progress" role={cap>0?'meter':undefined} aria-label={cap>0?'Tiến trình điểm dự kiến':undefined} aria-valuemin={cap>0?0:undefined} aria-valuemax={cap>0?cap:undefined} aria-valuenow={cap>0?Math.max(0,Math.min(cap,high)):undefined} aria-valuetext={cap>0?`Khoảng ước tính ${value} trên ${fmt(cap)} điểm, không phải điểm chính thức`:undefined}>
      {cap>0?<span className="forecast-progress-track" aria-hidden="true"><i className="forecast-progress-range" style={{width:`${level}%`}}/><i className="forecast-progress-solid" style={{width:`${lowLevel}%`}}/></span>:<span className="forecast-progress-caption">Chưa có mức trần</span>}
    </span>
    <span className="hero-forecast-hint"><span className="buddy-action-label">Xem chi tiết</span><span className="buddy-action-arrow is-diagonal" aria-hidden="true">↗</span></span>
  </a>;
}
