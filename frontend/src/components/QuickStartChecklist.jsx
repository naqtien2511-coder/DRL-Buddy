import {useId} from 'react';
import AnimatedCollapse from './AnimatedCollapse.jsx';
import { ChevronUp, Check, ArrowRight, Sparkles, LogIn, FileJson, Target, ShieldCheck } from 'lucide-react';
import { semesterGoal } from './dashboardPulse.mjs';

/** Server/auth evidence only. No local completion flags or automatic writes. */
export default function QuickStartChecklist({ profile, syncStatus, isGuest, onOpenAccount, collapsed=false, onToggle, sectionId }) {
 const contentId=useId();
 const steps=[
  {done:!isGuest,title:'Đăng nhập hồ sơ',action:'Đăng nhập ngay',section:'account-login',Icon:LogIn,description:'Một người bạn đồng hành mới.'},
  {done:Number(syncStatus?.count)>0,title:'Nhập JSON từ HCMUS',action:'Đồng bộ JSON',section:'account-sync',Icon:FileJson,description:'Mang điểm và lịch học về một nơi.'},
  {done:semesterGoal(profile).target!==null,title:'Đặt mục tiêu ĐRL',action:'Đặt mục tiêu',section:'account-profile',Icon:Target,description:'Chọn cột mốc cho học kỳ của bạn.'},
 ];
 const completed=steps.filter(s=>s.done).length;
 const next=steps.findIndex(s=>!s.done);
 if(completed===3)return null;
 return <AnimatedCollapse collapsed={collapsed}><section id={sectionId} className="quick-start-checklist" aria-label="Checklist khởi đầu">
  <header><div className="quick-start-heading"><span className="quick-start-emblem"><Sparkles size={22}/></span><div><span className="quick-start-kicker">CHUẨN BỊ MỘT CHÚT, ĐI XA HƠN</span><h2>Bắt đầu nhanh</h2></div></div><div className="quick-start-header-actions"><div className="quick-start-progress"><span>Hoàn thành {completed}/3</span><progress value={completed} max={3} aria-label="Tiến độ thiết lập hồ sơ"/></div><button type="button" className="quick-start-toggle" aria-expanded={!collapsed} aria-controls={contentId} onClick={onToggle}>Thu gọn<ChevronUp size={16}/></button></div></header>
  <div className="quick-start-body" id={contentId}><ol>{steps.map((step,i)=><li key={step.section} className={`${step.done?'is-complete':''} ${i===next?'is-next':''}`} aria-current={i===next?'step':undefined}><span className="quick-start-step" aria-hidden="true">{step.done?<Check size={16}/>:<step.Icon size={18}/>}</span><span>{step.title}</span><p className="quick-start-description">{step.description}</p>{step.done?<small><Check size={13}/>Đã hoàn thành</small>:<button type="button" data-quick-start-action={step.section} onClick={()=>onOpenAccount?.(step.section)}>{step.action}<ArrowRight size={14} aria-hidden="true"/></button>}<span className="quick-start-number" aria-hidden="true">0{i+1}</span></li>)}</ol>
  <p className="quick-start-scope"><ShieldCheck size={15} aria-hidden="true"/><span>Dữ liệu học tập hiện được lưu trên máy chủ dùng chung, chưa tách riêng theo tài khoản.</span></p>
 </div></section></AnimatedCollapse>;
}
