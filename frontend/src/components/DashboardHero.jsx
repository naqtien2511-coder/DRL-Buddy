import {ArrowRight} from 'lucide-react';
import BannerOcean from './BannerOcean.jsx';
import {dashboardGreeting} from './dashboardGreeting.mjs';
import useDashboardHeroMotion from './useDashboardHeroMotion.js';

/** The greeting is useful immediately; only its optional count needs the API. */
export default function DashboardHero({greetingName,completedCount,onOpenWarehouse,onViewProgress}){
 const root=useDashboardHeroMotion();
 return <section ref={root} className="dashboard-hero relative px-2 py-4 sm:px-4" data-hero-managed="true" aria-label="Lời chào từ ĐRL Buddy">
  <div className="hero-copy relative z-10">
   <span className="dashboard-kicker">GÓC RÈN LUYỆN CỦA BẠN</span>
   <h1 className="hero-greeting font-extrabold tracking-tight"><span className="greeting-ink">{dashboardGreeting(greetingName)}</span></h1>
   <p className="hero-message mt-3 text-sky-100">{Number(completedCount)>0?`Bạn đã tham gia ${completedCount} hoạt động. Xem lại tiến độ hoặc chọn hoạt động tiếp theo.`:'Bắt đầu với một hoạt động phù hợp lịch học của bạn.'}</p>
   <div className="dashboard-next-step">
    <button className="btn btn-primary dashboard-explore-cta" onClick={()=>onOpenWarehouse()}>Khám phá hoạt động<ArrowRight size={16} aria-hidden="true"/></button>
    <a href="#dashboard-progress" onClick={onViewProgress} className="dashboard-progress-link"><span className="buddy-action-label">Xem tiến độ của tôi</span><ArrowRight size={14} className="buddy-action-arrow" aria-hidden="true"/></a>
   </div>
  </div>
  <BannerOcean managed/>
 </section>;
}
