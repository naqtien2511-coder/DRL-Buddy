import { activityLocation } from "./activityLocation.mjs";
import ActivityMap from "./ActivityMap.jsx";
import ActivityOverview from "./ActivityOverview.jsx";
import { Award, CalendarDays, Clock3, MapPin, Building2, ArrowUpRight, Save, SlidersHorizontal, Check, CircleHelp } from "lucide-react";

function dateText(value) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("vi-VN") + (String(value).length > 10 ? ` · ${d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : "");
}
export default function ActivityDetail({ activity: a, form, setForm, saving, onSave, titleRef, labels, statuses, statusText }) {
  const location = activityLocation(a.location, a.campus);
  const criterion = a.criterion_code?.replace("TC_", "Nhóm ") || "Chưa phân loại";
  const source = /^https?:\/\//i.test(a.url || "") ? a.url : null;
  const registration = /^https?:\/\//i.test(a.registration_url || "") ? a.registration_url : null;
  return (
    <div className="card detail-editor warehouse-surface activity-detail-card activity-brief-card">
      <header className="activity-detail-heading">
        <div className="brief-header-copy"><span className="detail-reading-kicker">KHÁM PHÁ · HIỂU RÕ TRƯỚC KHI THAM GIA</span>
          <div className="detail-heading-tags"><span className="detail-criterion" data-criterion={a.criterion_code}><Award size={12} />{criterion}</span><span className="detail-verification">{statusText[a.status] || a.status || "Chưa xác minh"}</span></div>
          <h2 data-morph-part="title" ref={titleRef} tabIndex={-1} className="outline-none" title={a.title}>{a.title}</h2>
          <p><Building2 size={14} aria-hidden="true" />{a.organizer || "Chưa rõ đơn vị tổ chức"}</p>
        </div>
        <div className="brief-header-action">
          <span className="brief-eyebrow">CHI TIẾT HOẠT ĐỘNG</span>
          {registration ? <a className="btn btn-primary detail-register-link" href={registration} target="_blank" rel="noopener noreferrer">Đăng ký tham gia <ArrowUpRight size={16} aria-hidden="true" /></a> : <span className="brief-no-registration">Chưa có liên kết đăng ký</span>}
        </div>
      </header>
      <dl className="detail-info-list brief-fact-strip" aria-label="Thông tin chính">
        <div className="brief-fact-time"><dt><CalendarDays size={17} />Thời gian</dt><dd>{dateText(a.start_time)}</dd>{a.end_time && a.end_time !== a.start_time && <dd className="brief-end-time">Đến {dateText(a.end_time)}</dd>}</div>
        <div className="brief-fact-deadline"><dt><Clock3 size={17} />Hạn đăng ký</dt><dd>{dateText(a.registration_deadline)}</dd></div>
        <div className="brief-fact-place"><dt><MapPin size={17} />Địa điểm{location.badge && <span className="detail-campus-badge">{location.badge}</span>}</dt><dd><span className="brief-place-name" title={location.full || undefined}>{location.short || "Chưa cập nhật"}</span>{(location.shortened || location.full.length>90) && <details className="detail-address-full"><summary>Xem địa chỉ đầy đủ</summary><p>{location.full}</p></details>}<ActivityMap key={a.id} location={location.full} /></dd></div>
        <div className="brief-fact-score"><dt><Award size={17} />Điểm dự kiến</dt><dd><span data-morph-part="score">{a.score_range || "Chưa rõ"}</span><span className="brief-score-note">{a.scoring?.rule_code?`Mục ${a.scoring.rule_code} · có điều kiện`:a.scoring?.label||"Chưa đối chiếu quy chế"}</span></dd></div>
      </dl>
      {a.scoring&&<section className="activity-rule-evidence" aria-label="Căn cứ quy đổi điểm"><div><Award size={17}/><h3>{a.scoring.rule_code?`Căn cứ mục ${a.scoring.rule_code}`:'Chưa đủ căn cứ quy đổi'}</h3><span>Chưa phải điểm được duyệt</span></div><p>{a.scoring.reason}</p>{a.scoring.conditions.length>0&&<ul>{a.scoring.conditions.map(c=><li key={c}>{c}</li>)}</ul>}<a href={a.scoring.source_url} target="_blank" rel="noreferrer">Đối chiếu PDF gốc ↗</a></section>}
      <div className="activity-detail-layout">
        <section className="detail-facts" aria-label="Thông tin hoạt động">
          <ActivityOverview key={a.id} activityId={a.id} source={source} activity={a} />
        </section>
        <section className="detail-update" aria-label="Cập nhật hoạt động">
          <div className="brief-update-heading"><h3><SlidersHorizontal size={16} />Cập nhật của bạn</h3><span>Chỉ lưu khi bấm nút</span></div>
          <div className="feature-form brief-update-form">
            <label className="fld">Nhãn ĐRL<select aria-label="Nhãn ĐRL" className="input" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}>{labels.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
            <label className="fld">Trạng thái xác minh<select aria-label="Trạng thái xác minh" className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>{[...new Set([...statuses, form.status])].map(s => <option key={s} value={s}>{statusText[s] || s}</option>)}</select></label>
            <details className="brief-note-field activity-verification-note"><summary>Ghi chú xác minh <span>(tùy chọn)</span></summary><label className="fld">Nội dung bổ sung<textarea className="input detail-note" rows={2} placeholder="Thêm ghi chú của bạn…" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}/></label><p>Lưu cùng trạng thái xác minh trên máy chủ, không phải ghi chú riêng.</p></details>
            <label className={`detail-done brief-note-field ${form.done ? "is-done" : ""}`}><input type="checkbox" checked={form.done} onChange={e => setForm(f => ({ ...f, done: e.target.checked }))} /><span className="detail-checkbox-visual" aria-hidden="true"><Check size={14} /></span><span>Đã tham gia <small>(cập nhật dự kiến)</small></span></label>
            <button className="btn btn-primary detail-save brief-note-field" onClick={onSave} disabled={saving}><Save size={16} />{saving ? "Đang lưu…" : "Lưu thay đổi"}</button>
          </div>
        </section>
      </div>
      <footer className="brief-footer"><p><CircleHelp size={15} aria-hidden="true" /><span>Thông tin trích từ bài đã lưu.{" "}Điểm ĐRL cần được xác minh.</span></p></footer>
    </div>
  );
}
