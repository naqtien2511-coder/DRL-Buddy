import QuickStartChecklist from "../components/QuickStartChecklist.jsx";
import { useEffect, useRef, useState, useId } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "../services/api.js";
import Skeleton from "../components/Skeleton.jsx";
import BannerOcean from "../components/BannerOcean.jsx";
import ProjectedProgress from "../components/ProjectedProgress.jsx";
import QuickSemesterGoal from "../components/QuickSemesterGoal.jsx";
import WeeklyCartoonIcon from "../components/WeeklyCartoonIcon.jsx";
import HeroForecast from "../components/HeroForecast.jsx";
import DashboardSummary from "../components/DashboardSummary.jsx";
import { withCommittedInventory } from "../components/dashboardInventory.mjs";
import { activityStreak, weeklyClasses, semesterGoal } from "../components/dashboardPulse.mjs";
import { dashboardGreeting } from "../components/dashboardGreeting.mjs";

export default function Dashboard({ onOpenWarehouse, onSummaryNavigate, onOpenAccount, onOpenCriteria, onOpenPathway, isGuest = true, greetingName = '' }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [schedule, setSchedule] = useState(null);
  const statsHeading=useRef(null);
  const setupId=useId(),setupToggle=useRef(null);
  const [setupCollapsed,setSetupCollapsed]=useState(()=>{try{return sessionStorage.getItem('drl_quick_start_collapsed_v1')==='1';}catch{return false;}});
  const toggleSetup=()=>{const next=!setupCollapsed;setSetupCollapsed(next);try{sessionStorage.setItem('drl_quick_start_collapsed_v1',next?'1':'0');}catch{/* Folding still works without storage. */}requestAnimationFrame(()=>{if(next)setupToggle.current?.focus({preventScroll:true});else document.getElementById(setupId)?.querySelector('.quick-start-toggle')?.focus({preventScroll:true});});};

  const [guestNoteDismissed,setGuestNoteDismissed] = useState(()=>{try{return sessionStorage.getItem('drl_guest_note_dismissed_v1')==='1';}catch{return false;}});
  const dismissGuestNote=()=>{statsHeading.current?.focus({preventScroll:true});setGuestNoteDismissed(true);try{sessionStorage.setItem('drl_guest_note_dismissed_v1','1');}catch{/* Dismiss still works with storage disabled. */}};
  const scheduleRequest = useRef(0);

  const request = useRef(0);
  const load = event => {
    const snapshot = event?.detail?.inventory;
    if (snapshot) setD(current => withCommittedInventory(current, snapshot));
    const scheduleVersion = ++scheduleRequest.current;
    api.get('/schedule').then(value=>{if(scheduleVersion===scheduleRequest.current)setSchedule(Array.isArray(value?.items)?value.items:null);}).catch(()=>{if(scheduleVersion===scheduleRequest.current)setSchedule(null);});
    const version = ++request.current;
    api
      .get("/dashboard")
      .then(next => { if(version === request.current) { setD(withCommittedInventory(next, snapshot)); setErr(""); } })
      .catch(e => { if(version === request.current) setErr(e.message); });
  };
  useEffect(() => {
    load();
    const visible = () => { if (!document.hidden) load(); };
    window.addEventListener("focus", load);
    window.addEventListener("activities:changed", load);
    document.addEventListener("visibilitychange", visible);
    return () => {
      request.current++;scheduleRequest.current++;
      window.removeEventListener("focus", load);
      window.removeEventListener("activities:changed", load);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);

  if (err && !d)
    return (
      <div className="card border-red-200 p-6 text-sm text-red-600">{err}</div>
    );
  if (!d)
    return (
      <div className="space-y-5">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-5">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );

  const stats = d.stats || {};
  const setupIncomplete=isGuest||!(Number(d.sync_status?.count)>0)||semesterGoal(d.profile).target===null;
  const streak = activityStreak(d.completed);
  const classes = weeklyClasses(schedule);
  const scrollToProgress = event => {
    const target = document.getElementById("dashboard-progress");
    if (!target) return;
    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionOff = document.querySelector("[data-buddy-motion]")?.dataset.buddyMotion === "off";
    target.scrollIntoView({ behavior: reduceMotion || motionOff ? "instant" : "smooth", block: "start" });
  };

  return (
    <div className="dashboard-flow dashboard-editorial dashboard-proportions dashboard-bento" data-setup={setupIncomplete?(setupCollapsed?'collapsed':'expanded'):'complete'}>
      {/* Hero Banner + Cá voi góc phải trên */}
      <section
        className="dashboard-hero relative px-2 py-4 sm:px-4"
      >
        <div className="hero-copy relative z-10">
          <span className="dashboard-kicker">GÓC RÈN LUYỆN CỦA BẠN</span>
          <h1 className="hero-greeting font-extrabold tracking-tight">
            <span className="greeting-ink">{dashboardGreeting(greetingName)}</span>
          </h1>
          <p className="hero-message mt-3 text-sky-100">
            {Number(stats.n_completed) > 0
              ? `Bạn đã tham gia ${stats.n_completed} hoạt động. Xem lại tiến độ hoặc chọn hoạt động tiếp theo.`
              : "Bắt đầu với một hoạt động phù hợp lịch học của bạn."}
          </p>
          <div className="dashboard-next-step">
            <button className="btn btn-primary dashboard-explore-cta" onClick={() => onOpenWarehouse()}>Khám phá hoạt động <ArrowRight size={16} aria-hidden="true" /></button>
            <a href="#dashboard-progress" onClick={scrollToProgress} className="dashboard-progress-link"><span className="buddy-action-label">Xem tiến độ của tôi</span><ArrowRight size={14} className="buddy-action-arrow" aria-hidden="true"/></a>
          </div>
        </div>
        <BannerOcean />
      </section>

      <section className="weekly-pulse" aria-label="Nhịp độ tuần này">
        <h2>Nhịp độ tuần này</h2>
        <span className="weekly-pulse-divider divider-after-heading" aria-hidden="true"/>
        <span className="weekly-pulse-streak" title="Số ngày liên tiếp có hoạt động đã đánh dấu tham gia, tính theo ngày diễn ra; chuỗi được giữ nếu ngày gần nhất là hôm qua. Không phải số ngày đăng nhập."><WeeklyCartoonIcon kind="fire"/><span className="pulse-metric-copy">Chuỗi hoạt động: <strong>{streak===null?'Chưa đủ dữ liệu':`${streak} ngày`}</strong></span></span>
        <span className="weekly-pulse-divider divider-before-goal" aria-hidden="true"/>
        <QuickSemesterGoal profile={d.profile} isGuest={isGuest} onOpenAccount={onOpenAccount} onSaved={profile=>{request.current++;setD(current=>({...current,profile}));}}/>
        <button type="button" className="weekly-pulse-route" onClick={onOpenPathway}>Lộ trình tối ưu <ArrowRight size={14} aria-hidden="true"/></button>
      </section>

      <QuickStartChecklist sectionId={setupId} collapsed={setupCollapsed} onToggle={toggleSetup} profile={d.profile} syncStatus={d.sync_status} isGuest={isGuest} onOpenAccount={onOpenAccount}/>
      {isGuest && !guestNoteDismissed && <aside className="dashboard-guest-note"><span><strong>Chế độ khách</strong> · Dữ liệu bản chạy thử được lưu trên máy chủ dùng chung, không chỉ trong trình duyệt.</span><button type="button" onClick={onOpenAccount}>Mở Tài khoản <ArrowRight size={14} aria-hidden="true" /></button><button type="button" className="guest-note-close" aria-label="Ẩn thông báo chế độ khách" onClick={dismissGuestNote}>×</button></aside>}
      <div className="dashboard-stat-section">
        <div className="dashboard-section-heading dashboard-stat-heading"><h2 ref={statsHeading} tabIndex={-1}>Tổng quan học kỳ</h2><div className="dashboard-stat-tools"><span>Dữ liệu hiện có của bạn</span>{setupCollapsed&&setupIncomplete&&<button ref={setupToggle} type="button" className="quick-start-restore" aria-expanded="false" aria-controls={setupId} onClick={toggleSetup}>Mở Bắt đầu nhanh</button>}</div></div>
        {err && <p className="dashboard-refresh-error" role="alert">Chưa cập nhật được số liệu mới nhất: {err}</p>}
        <div className="dashboard-overview-grid">
          <div className="forecast-with-context"><HeroForecast totals={d.totals || {}} onViewDetails={scrollToProgress} />{(d.profile?.current_total_score == null || Number(d.profile.current_total_score)===0) && <p className="forecast-profile-prompt">{d.profile?.current_total_score == null ? 'Chưa có dữ liệu điểm nền tảng' : 'Điểm nền tảng đang là 0'} · <button type="button" onClick={()=>onOpenAccount('account-profile')}>Đăng nhập & nhập hồ sơ →</button></p>}</div>
          <DashboardSummary stats={stats} weeklyClasses={classes} onNavigate={onSummaryNavigate} />
        </div>
        <nav className="dashboard-inventory-links" aria-label="Dữ liệu bổ sung">
          <button type="button" data-stat="n_posts" onClick={()=>onSummaryNavigate?.('n_posts')}><span className="summary-value">{stats.n_posts??'—'}</span> bài đăng <ArrowRight size={13}/></button>
          <button type="button" data-stat="n_criteria" onClick={()=>onSummaryNavigate?.('n_criteria')}><span className="summary-value">{stats.n_criteria??'—'}</span> tiêu chí <ArrowRight size={13}/></button>
        </nav>
      </div>

      <div id="dashboard-progress" className="dashboard-progress-anchor">
      <ProjectedProgress
        onRefresh={() => load()}
        rows={d.progress_rows || []}
        totals={d.totals || {}}
        participationStats={stats}
        overflow={d.overflow || []}
        onExplore={onOpenWarehouse}
      />
      </div>

      <footer className="dashboard-footer" aria-label="Thông tin và hướng dẫn">
        <div className="dashboard-footer-top"><div><strong>ĐRL Buddy</strong><p>Hồ sơ sinh viên & dữ liệu HCMUS</p></div><nav aria-label="Liên kết cuối trang"><button onClick={onOpenAccount}>Mở Tài khoản <ArrowRight size={15} aria-hidden="true" /></button><button onClick={onOpenCriteria}>Quy chế ĐRL</button></nav></div>
        <details className="dashboard-footer-help"><summary>Hướng dẫn nhanh</summary><ol><li>Mở Tài khoản để cập nhật hồ sơ và đồng bộ dữ liệu.</li><li>Tìm hoạt động theo tiêu chí trong Kho hoạt động, xem chi tiết trước khi chọn tham gia.</li><li>Đánh dấu “Đã tham gia” để cập nhật phân bổ điểm dự kiến. Đây không phải điểm chính thức.</li></ol></details>
      </footer>


    </div>
  );
}
