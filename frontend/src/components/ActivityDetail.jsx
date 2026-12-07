import { activityLocation } from "./activityLocation.mjs";
import {activityPoints} from "./activityReading.mjs";
import ActivityCover from "./ActivityCover.jsx";
import {articleOrigin,publishedDate} from "./articleMedia.mjs";
import AnimatedDisclosure from "./AnimatedDisclosure.jsx";
import ActivityMap from "./ActivityMap.jsx";
import ActivityOverview from "./ActivityOverview.jsx";
import { Award, CalendarDays, Clock3, MapPin, Building2, ArrowUpRight, Save, SlidersHorizontal, Check, CircleHelp, Search } from "lucide-react";

function dateText(value) {
  if (!value) return "Chưa cập nhật";
  const d = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("vi-VN") + (String(value).length > 10 ? ` · ${d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}` : "");
}
export default function ActivityDetail({ activity: a, form, setForm, saving, onSave, onPlanJourney, onFindImage, imageStatus={}, titleRef, labels, statuses, statusText }) {
  const location = activityLocation(a.location, a.campus);
  const sc=a.scoring||{};
  const criterion=sc.criterion_number?`Tiêu chí ${sc.criterion_number}`:a.criterion_code?.replace("TC_", "Phần ")||"Chưa phân loại";
  const hierarchy=sc.rule_code?[sc.part_number?`Phần ${sc.part_number}`:null,sc.criterion_numbers?.length?`Tiêu chí ${sc.criterion_numbers.join(', ')}`:null,`Mục ${sc.rule_code}`].filter(Boolean).join(' · '):'Chưa xác định mục quy chế';
  const amount=activityPoints(a);
  const source = /^https?:\/\//i.test(a.url || "") ? a.url : null;
  const registration = /^https?:\/\//i.test(a.registration_url || "") ? a.registration_url : null;
  return (
    <div className="card detail-editor warehouse-surface activity-detail-card activity-brief-card">
      <header className="activity-detail-heading">
        <div className="brief-header-copy"><span className="detail-reading-kicker">01 / THÔNG TIN CHÍNH</span>
          <div className="detail-heading-tags"><span className="detail-criterion" data-criterion={a.criterion_code}><Award size={12} />{criterion}</span><span className="detail-verification">{statusText[a.status] || a.status || "Chưa xác minh"}</span></div>
          <h2 data-morph-part="title" ref={titleRef} tabIndex={-1} className="outline-none" title={a.title}>{a.title}</h2>
          <p><Building2 size={14} aria-hidden="true" />{a.organizer || "Chưa rõ đơn vị tổ chức"}</p>
        </div>
        <div className="brief-header-action">
          <span className="brief-eyebrow">THAM GIA HOẠT ĐỘNG</span>
          {onPlanJourney&&<button type="button" className="btn btn-ghost detail-journey-link" onClick={onPlanJourney}><MapPin size={15}/>Lập hành trình đến đây</button>}
          {registration ? <a className="btn btn-primary detail-register-link" href={registration} target="_blank" rel="noopener noreferrer">Đăng ký tham gia <ArrowUpRight size={16} aria-hidden="true" /></a> : <span className="brief-no-registration">Chưa có liên kết đăng ký</span>}
        </div>
      </header>
      <dl className="detail-info-list brief-fact-strip" aria-label="Thông tin chính">
        <div className="brief-fact-time"><dt><CalendarDays size={17} />Thời gian</dt><dd>{dateText(a.start_time)}</dd>{a.end_time && a.end_time !== a.start_time && <dd className="brief-end-time">Đến {dateText(a.end_time)}</dd>}{a.registration_deadline&&<dd className="brief-deadline-inline">Đăng ký trước {dateText(a.registration_deadline)}</dd>}</div>
        <div className="brief-fact-place"><dt><MapPin size={17} />Địa điểm{location.badge && <span className="detail-campus-badge">{location.badge}</span>}</dt><dd><span className="brief-place-name" title={location.full || undefined}>{location.short || "Chưa cập nhật"}</span>{(location.shortened || location.full.length>90) && <details className="detail-address-full"><summary>Xem địa chỉ đầy đủ</summary><p>{location.full}</p></details>}<ActivityMap key={a.id} location={location.full} /></dd></div>
        <div className="brief-fact-score" data-score-known={sc.known??null}><dt><Award size={17} />Mức theo quy chế</dt><dd><span data-morph-part="score">{amount}</span><span className="brief-score-note">{a.scoring?.rule_code?`Mục ${a.scoring.rule_code} · ${sc.level_pending?'chờ xác nhận cấp':'có điều kiện'}`:a.scoring?.label||"Chưa đối chiếu quy chế"}</span></dd></div>
      </dl>
      {a.scoring&&<section className="activity-rule-evidence rule-reading-card" aria-label="Căn cứ quy đổi điểm">
        <AnimatedDisclosure className="activity-rule-disclosure" summary={<><Award size={18}/><span><b>{hierarchy}</b><small>{sc.level_pending?'Cấp Khoa +5đ · cấp Trường trở lên +10đ':sc.known?'Xem điều kiện tính điểm':'Xem thông tin còn thiếu'}</small></span></>}>
          {sc.match_note&&<p className="rule-match-note"><b>Gợi ý đối chiếu:</b> {sc.match_note}</p>}
          {sc.part_title&&<p><b>Phần {sc.part_number}:</b> {sc.part_title}</p>}
          {sc.criterion_title&&<p><b>Tiêu chí {sc.criterion_number}:</b> {sc.criterion_title}</p>}
          <p><b>{sc.rule_code?`Mục ${sc.rule_code}: `:''}</b>{sc.reason}</p>
          {sc.conditions?.length>0&&<ul>{sc.conditions.map(c=><li key={c}>{c}</li>)}</ul>}
          <p className="rule-approval-note">Cần minh chứng và trường xác nhận; chưa phải điểm đã được duyệt.</p>
          <a href={sc.source_url} target="_blank" rel="noopener noreferrer">Đọc quy chế gốc ↗</a>
        </AnimatedDisclosure>
      </section>}
      {onFindImage&&<section className="activity-image-recovery" aria-label="Bổ sung ảnh hoạt động">
        <button className="btn btn-ghost" type="button" onClick={onFindImage} disabled={imageStatus.busy}><Search size={15} aria-hidden="true"/>{imageStatus.busy?'Đang tìm ảnh…':a.image_url?'Cập nhật ảnh từ nguồn':'Tìm ảnh theo tiêu đề gốc'}</button>
        <p role="status">{imageStatus.message||'Ưu tiên ảnh trong RSS; nếu thiếu, đối chiếu bài chính thức. Không dùng ảnh ngẫu nhiên.'}</p>
      </section>}
      <div className="activity-content-split">
      {a.image_url&&<figure className="activity-article-figure"><ActivityCover key={`${a.id}:${a.image_revision||0}`} url={a.image_url} detail/><figcaption>{a.image_method==='title_match'?'Ảnh đối chiếu theo tiêu đề gốc':`Ảnh từ ${articleOrigin(a)}`}{publishedDate(a.published_at)?` · Đăng ${publishedDate(a.published_at)}`:''}{(a.image_page_url||source)&&<a href={a.image_page_url||source} target="_blank" rel="noopener noreferrer">{a.image_method==='title_match'?'Xem nguồn ảnh':'Xem bài gốc'} ↗</a>}</figcaption></figure>}
      <div className="activity-detail-layout">
        <section className="detail-facts" aria-label="Thông tin hoạt động">
          <ActivityOverview key={a.id} activityId={a.id} source={source} activity={a} />
        </section>
        <section className="detail-update" aria-label="Cập nhật hoạt động">
          <div className="brief-update-heading"><h3><Check size={16} />03 / Ghi nhận tham gia</h3></div>
          <p className="participation-guidance">Đánh dấu sau khi tham gia, rồi bấm lưu.</p>
          <div className="feature-form brief-update-form">
            <details className="activity-admin-fields"><summary><SlidersHorizontal size={14}/>Thông tin xác minh</summary><div>
            <label className="fld">Nhãn ĐRL<select aria-label="Nhãn ĐRL" className="input" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}>{labels.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
            <label className="fld">Trạng thái xác minh<select aria-label="Trạng thái xác minh" className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>{[...new Set([...statuses, form.status])].map(s => <option key={s} value={s}>{statusText[s] || s}</option>)}</select></label>
            <details className="brief-note-field activity-verification-note"><summary>Ghi chú xác minh <span>(tùy chọn)</span></summary><label className="fld">Nội dung bổ sung<textarea className="input detail-note" rows={2} placeholder="Thêm ghi chú của bạn…" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}/></label><p>Lưu cùng trạng thái xác minh trên máy chủ, không phải ghi chú riêng.</p></details>
            </div></details>
            <label className={`detail-done brief-note-field ${form.done ? "is-done" : ""}`}><input type="checkbox" disabled={saving} checked={form.done} onChange={e => setForm(f => ({ ...f, done: e.target.checked }))} /><span className="detail-checkbox-visual" aria-hidden="true"><Check size={14} /></span><span className="detail-done-copy">Đã tham gia <small>Chỉ cập nhật dự kiến</small></span><span className={`participation-score ${sc.known?"is-known":"is-pending"}`}><strong>{amount}</strong><small>{sc.known?"có điều kiện":"chưa đối chiếu"}</small></span></label>
            <button className="btn btn-primary detail-save brief-note-field" onClick={onSave} disabled={saving}><Save size={16} />{saving ? "Đang lưu…" : "Lưu thay đổi"}</button>
          </div>
        </section>
      </div>
      </div>
      <footer className="brief-footer">{a.title_adjustment&&<p className="title-adjustment-note" title={a.source_title}>{a.title_adjustment}</p>}<p><CircleHelp size={15} aria-hidden="true" /><span>Điểm theo quy chế không đồng nghĩa với điểm đã được duyệt.</span></p></footer>
    </div>
  );
}
