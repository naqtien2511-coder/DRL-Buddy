import { Check, ArrowRight } from 'lucide-react';
import { semesterGoal } from './dashboardPulse.mjs';

/** Server/auth evidence only. No local completion flags or automatic writes. */
export default function QuickStartChecklist({ profile, syncStatus, isGuest, onOpenAccount }) {
 const steps=[
  {done:!isGuest,title:'Đăng nhập tài khoản cá nhân',action:'Đăng nhập ngay',section:'account-login'},
  {done:Number(syncStatus?.count)>0,title:'Nhập điểm & TKB từ HCMUS',action:'Đồng bộ JSON',section:'account-sync'},
  {done:semesterGoal(profile).target!==null,title:'Chọn mục tiêu điểm ĐRL học kỳ',action:'Đặt mục tiêu',section:'account-profile'},
 ];
 const completed=steps.filter(s=>s.done).length;
 if(completed===3)return null;
 return <section className="quick-start-checklist" aria-label="Checklist khởi đầu">
  <header><h2>Bắt đầu nhanh</h2><span>Hoàn thành {completed}/3</span><progress value={completed} max={3} aria-label="Tiến độ thiết lập hồ sơ"/></header>
  <ol>{steps.map((step,i)=><li key={step.section} className={step.done?'is-complete':''}><span className="quick-start-step" aria-hidden="true">{step.done?<Check size={14}/>:i+1}</span><span>{step.title}</span>{step.done?<small>Đã hoàn thành</small>:<button type="button" onClick={()=>onOpenAccount?.(step.section)}>{step.action}<ArrowRight size={13} aria-hidden="true"/></button>}</li>)}</ol>
  <p>Dữ liệu học tập hiện được lưu trên máy chủ dùng chung, chưa tách riêng theo tài khoản.</p>
 </section>;
}
