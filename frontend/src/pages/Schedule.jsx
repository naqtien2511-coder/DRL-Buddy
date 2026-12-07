import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import Skeleton from "../components/Skeleton.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import { Navigation, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, Clock3, BookOpen, MapPin, ListChecks } from "lucide-react";

const DAYS = [["MON", "Thứ 2"], ["TUE", "Thứ 3"], ["WED", "Thứ 4"], ["THU", "Thứ 5"], ["FRI", "Thứ 6"], ["SAT", "Thứ 7"], ["SUN", "Chủ nhật"]];
const dayText = value => DAYS.find(([v]) => v.toLowerCase() === String(value).toLowerCase().slice(0, 3))?.[1] || value || "Chưa rõ ngày";
export default function Schedule({ onOpenSync, onOpenJourney }) {
  const toast = useToast();
  const [view, setView] = useState("month");
  const [offset, setOffset] = useState(0);
  const [monthOff, setMonthOff] = useState(0);
  const [cal, setCal] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const calendarRoot = useRef(null);
  const planForm = useRef(null);
  const planName = useRef(null);
  const [list, setList] = useState(null);
  const [calLoading, setCalLoading] = useState(true);
  const [calError, setCalError] = useState("");
  const calDirection = useRef("forward");
  const [form, setForm] = useState({ name: "", day_of_week: "MON", start_time: "07:00", end_time: "09:00", room: "" });
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const calRequest = useRef(0);
  const loadCal = useCallback(() => {
    const request = ++calRequest.current;
    setCalLoading(true); setCalError("");
    const direction = calDirection.current;
    const p = view === "week" ? `?offset=${offset}` : (() => {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + monthOff);
      return `?year=${d.getFullYear()}&month=${d.getMonth() + 1}`;
    })();
    api.get(`/schedule/${view}${p}`).then(r => {
      if (request === calRequest.current) setCal({ ...r, _view: view, _version: request, _direction: direction });
    }).catch(e => { if (request === calRequest.current) { setCalError(e.message); toast(e.message, "err"); } }).finally(() => { if (request === calRequest.current) setCalLoading(false); });
  }, [view, offset, monthOff, toast]);
  const weekAgenda = useMemo(() => {
    if (cal?._view !== "week" || !cal.html) return [];
    const doc = new DOMParser().parseFromString(cal.html, "text/html");
    const headers = [...doc.querySelectorAll(".cal-head")];
    return [...doc.querySelectorAll(".cal-col")].map((col, i) => ({
      day: [headers[i]?.querySelector(".cal-dow")?.textContent, headers[i]?.querySelector(".cal-date")?.textContent].filter(Boolean).join(" · ") || DAYS[i]?.[1],
      events: [...col.querySelectorAll(".cal-event")].map(e => ({ title: e.querySelector("b")?.textContent || "Hoạt động", time: e.querySelector("i")?.textContent || "", room: e.querySelector(".cal-room")?.textContent || "", tone: [...e.classList].find(c => c.startsWith("course-tone-")) || "", personal: e.classList.contains("cal-personal") })),
    }));
  }, [cal]);
  useEffect(() => {
    setSelectedDay(null);
    calendarRoot.current?.querySelectorAll(".mcal-cell").forEach((cell, i) => {
      const day = cell.querySelector(".mcal-num")?.textContent || "";
      cell.tabIndex = 0; cell.setAttribute("role", "button");
      cell.setAttribute("aria-label", `${DAYS[i % 7]?.[1]}, ngày ${day}, ${cell.querySelectorAll(".mcal-chip").length} mục hiển thị`);
      cell.setAttribute("aria-pressed", "false");
    });
  }, [cal?._version]);
  const selectCalendarDay = cell => {
    if (!cell || cal?._view !== "month") return;
    calendarRoot.current?.querySelectorAll(".mcal-cell").forEach(n => n.setAttribute("aria-pressed", String(n === cell)));
    setSelectedDay({ day: cell.querySelector(".mcal-num")?.textContent || "", outside: cell.classList.contains("mcal-out"), entries: [...cell.querySelectorAll(".mcal-chip")].map(n => n.title || n.textContent), more: cell.querySelector(".mcal-more")?.textContent || "" });
  };
  const loadList = useCallback(() => { api.get("/schedule").then(r => setList(r.items || [])).catch(e => toast(e.message, "err")); }, [toast]);
  useEffect(() => { loadCal(); return () => { calRequest.current += 1; }; }, [loadCal]);
  useEffect(loadList, [loadList]);
  const add = async e => {
    e.preventDefault();
    if (!form.name.trim()) { toast("Nhập tên hoạt động", "err"); return; }
    if (![form.start_time, form.end_time].every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) { toast("Nhập giờ 24h theo HH:mm", "err"); return; }
    if (!form.start_time || !form.end_time || form.end_time <= form.start_time) { toast("Giờ kết thúc cần sau giờ bắt đầu", "err"); return; }
    setBusy(true);
    try {
      await api.post("/schedule", { course_name: form.name.trim(), day_of_week: form.day_of_week, start_time: form.start_time, end_time: form.end_time, event_type: "personal", course_code: "PERSONAL", room: form.room.trim() });
      toast("Đã thêm vào thời khóa biểu", "ok"); setForm(f => ({ ...f, name: "", room: "" })); loadCal(); loadList();
    } catch (e) { toast(e.message, "err"); } finally { setBusy(false); }
  };
  const del = async id => {
    setDeleting(id);
    try { await api.del(`/schedule/${id}`); toast("Đã xoá", "ok"); loadCal(); loadList(); }
    catch (e) { toast(e.message, "err"); } finally { setDeleting(null); }
  };
  const step = dir => { calDirection.current = dir > 0 ? "forward" : "back"; if (view === "week") setOffset(o => o + dir); else setMonthOff(m => m + dir); };
  const title = cal?.label || (cal?.week_start ? `Tuần từ ${new Date(cal.week_start + "T00:00:00").toLocaleDateString("vi-VN")}` : "Đang tải lịch…");
  return (
    <div className="schedule-page ocean-feature space-y-5">
      <PageHeader variant="schedule" title="Thời khóa biểu" subtitle="Dành chỗ cho việc học, hoạt động và cả thời gian của bạn." icon={CalendarDays} />
      <SummaryStats label="Tổng quan thời khóa biểu" items={[
        { Icon: BookOpen, title: "Mục trong lịch", sticker:"schedule", value: list?.length, tone: "amber" },
        { Icon: CalendarDays, title: "Ngày có lịch", sticker:"layers", value: list ? new Set(list.map(i => i.day_of_week?.toLowerCase().slice(0, 3)).filter(Boolean)).size : null, tone: "mint" },
        { Icon: ListChecks, title: "Lịch cá nhân", sticker:"account", value: list?.filter(i => i.event_type === "personal").length, tone: "sky" },
      ]} />
      <section className="card feature-surface schedule-calendar overflow-hidden" aria-label="Lịch học tháng và tuần">
        <div className="schedule-toolbar">
          <div><span className="feature-eyebrow">LỊCH CỦA BẠN</span><h2 aria-live="polite">{title}</h2></div>
          <div className="schedule-view-switch" data-view={view} role="group" aria-label="Chế độ xem lịch">
            <button aria-pressed={view === "month"} onClick={() => { calDirection.current = "fade"; setView("month"); }}>Tháng</button>
            <button aria-pressed={view === "week"} onClick={() => { calDirection.current = "fade"; setView("week"); }}>Tuần</button>
          </div>
          <button className="btn btn-ghost schedule-add-shortcut" aria-label="Thêm lịch cá nhân" onClick={() => { const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector("[data-buddy-motion]")?.dataset.buddyMotion === "off"; planForm.current?.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" }); planName.current?.focus({ preventScroll: true }); }}><Plus size={15} /><span>Thêm lịch<span className="schedule-add-label-extra"> cá nhân</span></span></button>
          <div className="schedule-date-nav">
            <button className="btn btn-ghost" onClick={() => step(-1)} aria-label="Trước"><ChevronLeft size={16} /></button>
            <button className="btn btn-ghost" onClick={() => { calDirection.current = "fade"; setOffset(0); setMonthOff(0); }}>Hôm nay</button>
            <button className="btn btn-ghost" onClick={() => step(1)} aria-label="Sau"><ChevronRight size={16} /></button>
          </div>
        </div>
        {list && !list.length && <aside className="schedule-empty-guidance"><strong>Chưa có lịch học hoặc sự kiện nào.</strong><p>Bấm “+ Thêm lịch cá nhân” hoặc <button type="button" onClick={onOpenSync}>Đồng bộ file JSON từ HCMUS →</button> để nhập TKB và giúp Buddy tránh trùng giờ học.</p></aside>}
        <div ref={calendarRoot} onClick={e => selectCalendarDay(e.target.closest(".mcal-cell"))} onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".mcal-cell")) { e.preventDefault(); selectCalendarDay(e.target); } }} className={`schedule-calendar-viewport ${calLoading && cal ? "is-updating" : ""}`} data-calendar-view={cal?._view || view} tabIndex={0} aria-label="Lưới lịch, cuộn để xem thêm" aria-busy={calLoading}>
          {!cal ? <div className="p-5">{calLoading ? <Skeleton className="h-[430px] w-full" /> : <p className="text-sm text-muted">Không tải được lịch.</p>}</div> : <div key={cal._version} className={`cal-box calendar-swap swap-${cal._direction}`} dangerouslySetInnerHTML={{ __html: cal.html }} />}
        </div>
        {cal?._view === "month" && <section className="calendar-day-detail" aria-label="Chi tiết ngày đã chọn" aria-live="polite">
          {selectedDay ? <><h3>Ngày {selectedDay.day}{selectedDay.outside ? " (tháng liền kề)" : ` / ${cal.month}`}</h3>{selectedDay.entries.length ? <ul>{selectedDay.entries.map((entry, i) => <li key={i}><Clock3 size={14} /><span>{entry}</span></li>)}</ul> : <p>Ngày này chưa có lịch hiển thị.</p>}{selectedDay.more && <p>{selectedDay.more}. Xem thêm trong danh sách Lịch đã lưu phía dưới.</p>}</> : <p>Chọn một ngày để đọc đầy đủ tên môn và thời gian.</p>}
        </section>}
        {cal?._view === "week" && <section className="calendar-week-agenda" aria-label="Lịch tuần theo ngày">{weekAgenda.map((day,i) => <article key={i}><h3>{day.day}</h3>{day.events.length ? <ul>{day.events.map((event,j) => <li key={j} className={event.personal ? "is-personal" : event.tone}><strong>{event.title}</strong><span><Clock3 size={13}/>{event.time}</span>{event.room && <span><MapPin size={13}/>{event.room}</span>}</li>)}</ul> : <p>Chưa có lịch</p>}</article>)}</section>}
        {calError && <div role="alert" className="p-4 text-xs text-red-600">{calError}<button className="ml-3 underline" onClick={loadCal}>Thử lại</button></div>}
        {list?.length > 0 && !list.some(i=>i.event_type !== 'personal' && Number(i.is_demo)!==1) && <aside className="schedule-empty-guidance"><p>Chưa có lịch học từ trường · <button type="button" onClick={onOpenSync}>Đồng bộ file JSON từ HCMUS →</button> để nhập TKB và tránh trùng giờ hoạt động.</p></aside>}
        {onOpenJourney&&<div className="journey-calendar-shortcut"><span><Navigation size={16}/>Để dành thời gian di chuyển trước hoạt động.</span><button type="button" className="journey-text-button" onClick={onOpenJourney}>Lên hành trình<ArrowRight size={14}/></button></div>}
        <div className="schedule-legend"><span><i className="legend-class" />Lịch học · Màu theo môn</span><span><i className="legend-personal" />Cá nhân · Viền nét đứt</span><span className="ml-auto">{(cal?._view || view) === "month" ? "Chọn ngày để xem chi tiết" : "Lịch theo tuần"}</span></div>
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-5">
        <section ref={planForm} className="card feature-surface schedule-plan-form p-5 sm:p-6 xl:col-span-2">
          <header className="workspace-heading"><span className="workspace-icon profile-icon"><WorkspaceStickerIcon kind="schedule"/></span><div><h2>Thêm một kế hoạch</h2><p>Hoạt động cá nhân lặp lại theo tuần.</p></div></header>
          <form onSubmit={add} className="feature-form mt-5 grid gap-4">
            <label className="fld"><span>Tên hoạt động <span className="text-red-500">*</span></span><input ref={planName} className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ví dụ: CLB tiếng Anh" required /></label>
            <label className="fld">Ngày trong tuần<select aria-label="Ngày trong tuần" className="input" value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })}>{DAYS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="fld">Bắt đầu<input className="input" type="text" inputMode="numeric" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxLength={5} placeholder="HH:mm" title="Giờ 24h, ví dụ 07:30 hoặc 17:10" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} required /></label>
              <label className="fld">Kết thúc<input className="input" type="text" inputMode="numeric" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxLength={5} placeholder="HH:mm" title="Giờ 24h, ví dụ 07:30 hoặc 17:10" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} required /></label>
            </div>
            <p className="text-xs text-muted">Giờ 24h · Nhập HH:mm, ví dụ 07:30 hoặc 17:10.</p>
            <label className="fld">Địa điểm / Ghi chú (tùy chọn)<input className="input" value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} placeholder="Ví dụ: Phòng B12, sinh hoạt CLB" /></label>
            <button className="btn btn-primary schedule-add-submit min-h-11 rounded-xl" disabled={busy}><Plus size={16} />{busy ? "Đang thêm…" : "Thêm vào lịch"}</button>
          </form>
        </section>
        <section className="card feature-surface overflow-hidden xl:col-span-3" aria-label="Danh sách lịch đã lưu">
          <div className="feature-section-heading"><div><h2>Lịch đã lưu</h2><p>Tất cả môn học và kế hoạch của bạn.</p></div><span className="workspace-chip">{list?.length ?? "..."} mục</span></div>
          {!list ? <div className="p-5"><Skeleton className="h-40 w-full" /></div> : !list.length ? <div className="feature-empty"><WorkspaceStickerIcon kind="schedule"/><h3>Lịch đang chờ kế hoạch đầu tiên</h3><p>Thêm hoạt động cá nhân hoặc đồng bộ lịch từ HCMUS.</p></div> : <div className="schedule-agenda">{list.map(it => <div className={`agenda-row ${it.event_type === "personal" ? "is-personal" : ""}`} key={it.id}>
            <span className={`agenda-day ${it.event_type === "personal" ? "" : `course-tone-${it.course_tone ?? 0}`}`}>{dayText(it.day_of_week)}</span>
            <div className="min-w-0 flex-1"><h3>{it.course_name || it.name || it.course_code || "Chưa có tên"}</h3><p><Clock3 size={11} aria-hidden="true" />{it.start_time || "?"} – {it.end_time || "?"}{(it.room || it.notes) && <><MapPin size={11} aria-hidden="true" />{[it.room, it.notes].filter(Boolean).join(" · ")}</>}</p></div>
            <button className="agenda-delete" onClick={() => del(it.id)} disabled={deleting !== null} aria-label={`Xoá ${it.course_name || it.name || "hoạt động"}`} title="Xoá khỏi lịch"><Trash2 size={15} /></button>
          </div>)}</div>}
        </section>
      </div>
    </div>
  );
}
