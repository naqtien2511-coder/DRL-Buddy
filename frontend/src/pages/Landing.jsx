import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Waves, Moon, Sun, Compass, CalendarDays, Target, FileJson, Check, ShieldCheck, Sparkles, BookOpen, MapPin, Clock3, Pause, Play } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import Whale from '../components/Whale.jsx';

function ActivityPicture(){return <div className="landing-product-picture picture-activities" aria-label="Minh họa thẻ hoạt động, không phải dữ liệu trực tiếp"><span className="landing-picture-label">MỘT GÓC KHO HOẠT ĐỘNG · MINH HỌA</span><div className="landing-demo-ticket"><span className="demo-ticket-icon"><BookOpen size={25}/></span><div><small>GÓC HỌC THUẬT</small><strong>Thêm một điều mới để khám phá.</strong><span><MapPin size={12}/>Xem địa điểm trong thông báo</span></div><ArrowUpRight size={19}/></div><div className="landing-demo-ticket ticket-second"><span className="demo-ticket-icon"><Sparkles size={25}/></span><div><small>VÌ CỘNG ĐỒNG</small><strong>Một hoạt động, một trải nghiệm.</strong><span><Clock3 size={12}/>Chủ động xem lịch tham gia</span></div><ArrowUpRight size={19}/></div><span className="landing-picture-note"><Check size={14}/>Có nguồn để bạn kiểm tra lại</span></div>;}
function CalendarPicture(){const days=['T2','T3','T4','T5','T6'];return <div className="landing-product-picture picture-calendar" aria-label="Minh họa thời khóa biểu, không phải lịch học thật"><div className="demo-calendar-top"><span><CalendarDays size={18}/>Tuần của bạn</span><small>MINH HỌA</small></div><div className="demo-calendar-grid">{days.map((d,i)=><div key={d}><strong>{d}</strong><div className="demo-day-track">{[0,2,3].includes(i)&&<span className={`demo-class class-${i}`}>Lịch học</span>}{i===1&&<span className="demo-event">Hoạt động</span>}</div></div>)}</div><div className="demo-calendar-key"><span><i/>Lịch học</span><span><i/>Hoạt động</span></div></div>;}
function GoalPicture(){return <div className="landing-product-picture picture-goal" aria-label="Minh họa các bước theo dõi mục tiêu"><span className="landing-picture-label">MỤC TIÊU DO BẠN CHỌN · MINH HỌA</span><div className="landing-demo-goal"><span className="demo-goal-target"><Target size={51} strokeWidth={1.6}/></span><div><small>KHÔNG CẦN VỘI</small><strong>Từng bước tiến lên.</strong><span>Chủ động với học kỳ của mình.</span></div></div><ol className="demo-goal-steps"><li><Check size={13}/>Cập nhật hồ sơ</li><li><Compass size={13}/>Khám phá hoạt động</li><li><Target size={13}/>Theo dõi mục tiêu</li></ol></div>;}

/** Public entry only: no dashboard/student reads, imports or collection effects. */
export default function Landing({onLogin,onStart,onExplore,motion=true}){
 const root=useRef(null);
 const [paused,setPaused]=useState(false);
 const navigation=useRef(null),arrival=useRef(null);
 const [activeAnchor,setActiveAnchor]=useState('');
 const cancelNavigation=()=>{navigation.current?.();navigation.current=null;arrival.current?.cancel();arrival.current=null;};
 useEffect(()=>()=>{navigation.current?.();arrival.current?.cancel();},[]);
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const reduce=()=>{if(media.matches){cancelNavigation();window.scrollTo({top:window.scrollY,behavior:'instant'});}};
  media.addEventListener('change',reduce);return()=>media.removeEventListener('change',reduce);
 },[]);
 useEffect(()=>{if(!motion||paused){cancelNavigation();window.scrollTo({top:window.scrollY,behavior:'instant'});}},[motion,paused]);
 const navigateSection=e=>{
  const link=e.target.closest('a[href^="#"]');
  if(!link||!root.current?.contains(link)||link.classList.contains('landing-skip')||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const hash=link.getAttribute('href'),target=document.getElementById(hash.slice(1));
  if(!target)return;
  e.preventDefault();cancelNavigation();setActiveAnchor(hash);
  const animated=motion&&!paused&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heading=target.querySelector('h1,h2')||target;
  const finish=()=>{
   navigation.current?.();navigation.current=null;
   heading.focus({preventScroll:true});
   if(animated&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&heading.animate)arrival.current=heading.animate([{opacity:.65,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,easing:'cubic-bezier(.16,1,.3,1)'});
  };
  if(location.hash!==hash)history.pushState(null,'',hash);
  if(animated){
   const timer=setTimeout(finish,1400);
   document.addEventListener('scrollend',finish,{once:true});
   navigation.current=()=>{clearTimeout(timer);document.removeEventListener('scrollend',finish);};
  }
  target.scrollIntoView({behavior:animated?'smooth':'instant',block:'start'});
  if(!animated)finish();
 };
 const [pageVisible,setPageVisible]=useState(()=>!document.hidden);
 useEffect(()=>{const sync=()=>setPageVisible(!document.hidden);document.addEventListener('visibilitychange',sync);return()=>document.removeEventListener('visibilitychange',sync);},[]);
 useEffect(()=>{
  const node=root.current;
  if(!node||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
   target.dataset.inView=String(isIntersecting);
   if(isIntersecting)target.dataset.revealed='true';
  }),{threshold:0.12});
  const targets=node.querySelectorAll('.landing-hero-art,.landing-section-intro,.landing-feature-row,.landing-how-grid > li,.landing-data-note,.landing-final-cta');
  targets.forEach(el=>observer.observe(el));
  return()=>observer.disconnect();
 },[]);
 const {resolvedTheme,setTheme}=useTheme();
 useEffect(()=>{const title=document.title;document.title='ĐRL Buddy · Học kỳ nhẹ hơn, có Buddy đồng hành';return()=>{document.title=title;};},[]);
 return <div ref={root} onClick={navigateSection} className="buddy-landing" data-page="landing" data-animated={motion&&!paused&&pageVisible ? 'true' : 'false'}>
  <a className="landing-skip" href="#landing-main">Đến nội dung chính</a>
  <header className="landing-header">
   <a className="landing-brand" href="#landing-top" aria-label="ĐRL Buddy — trang chủ"><span><Whale className="landing-logo-whale"/></span><strong>ĐRL Buddy<span>NGƯỜI BẠN NHỎ CỦA HỌC KỲ</span></strong></a>
   <nav className="landing-top-nav" aria-label="Điều hướng trang giới thiệu"><a href="#landing-features" aria-current={activeAnchor==='#landing-features'?'location':undefined}>Khám phá Buddy</a><a href="#landing-how" aria-current={activeAnchor==='#landing-how'?'location':undefined}>Bắt đầu thế nào?</a></nav>
   <div className="landing-header-actions"><button className="landing-motion" aria-label={paused?'Bật chuyển động trang chủ':'Tạm dừng chuyển động trang chủ'} aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button><button className="landing-theme" aria-label={resolvedTheme==='dark'?'Bật giao diện sáng':'Bật giao diện tối'} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setTheme(resolvedTheme==='dark'?'light':'dark',{x:r.x+r.width/2,y:r.y+r.height/2});}}>{resolvedTheme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button><button className="landing-login" data-landing-action="header-login" onClick={onLogin}>Đăng nhập<ArrowRight size={15}/></button></div>
  </header>
  <main id="landing-main" tabIndex={-1}>
   <section className="landing-hero landing-width" id="landing-top" aria-labelledby="landing-title">
    <div className="landing-hero-art" aria-hidden="true"><div className="landing-sea-circle"/><div className="landing-art-orbit orbit-a"/><div className="landing-art-orbit orbit-b"/><svg className="landing-sea-path" viewBox="0 0 480 390" fill="none"><path d="M19 257C83 208 126 341 215 299S375 230 455 277" stroke="currentColor" strokeWidth="2" strokeDasharray="5 9"/><path d="M47 301c88-9 93 56 195 29s153-30 195 4" stroke="currentColor" opacity=".4" strokeWidth="2"/></svg><Whale className="landing-hero-whale"/><span className="landing-art-chip art-chip-calendar"><CalendarDays size={23}/><span>Lịch học<br/><strong>Gọn một nơi</strong></span></span><span className="landing-art-chip art-chip-target"><Target size={24}/><span>Mục tiêu<br/><strong>Bạn tự chọn</strong></span></span><span className="landing-art-chip art-chip-compass"><Compass size={20}/>Một hành trình mới!</span><span className="landing-art-spark spark-one">✦</span><span className="landing-art-spark spark-two">✦</span><span className="landing-art-bubble bubble-one"/><span className="landing-art-bubble bubble-two"/><span className="landing-art-bubble bubble-three"/></div>
    <div className="landing-hero-copy"><span className="landing-eyebrow"><Waves size={17}/>CHÀO BẠN, MÌNH LÀ ĐRL BUDDY</span><h1 id="landing-title" tabIndex={-1}>Học kỳ nhẹ hơn.<br/>Có Buddy <span>đồng hành.</span></h1><p>Khám phá hoạt động, sắp xếp lịch học và từng bước chạm mục tiêu điểm rèn luyện của bạn.</p><div className="landing-hero-cta"><button className="landing-primary" data-landing-action="hero-start" onClick={onStart}>Bắt đầu cùng Buddy<ArrowRight size={18}/></button><button className="landing-secondary" data-landing-action="hero-login" onClick={onLogin}>Mình đã có tài khoản</button><button className="landing-guest-entry" data-landing-action="hero-guest" onClick={onExplore}>Trải nghiệm không đăng nhập<ArrowUpRight size={15}/></button></div><span className="landing-hero-note"><ShieldCheck size={14}/>Không cần cung cấp mật khẩu HCMUS.</span></div>
   </section>
   <div className="landing-feature-strip"><div className="landing-width"><span><Compass/>Khám phá hoạt động</span><span><CalendarDays/>Sắp xếp lịch học</span><span><Target/>Theo dõi mục tiêu ĐRL</span></div></div>
   <section className="landing-features landing-width" id="landing-features" aria-labelledby="landing-features-title"><div className="landing-section-intro"><span className="landing-eyebrow">ÍT LOAY HOAY HƠN, THÊM TRẢI NGHIỆM</span><h2 id="landing-features-title" tabIndex={-1}>Việc học đã nhiều.<br/>Để Buddy giúp một chút nhé.</h2><p>Một góc nhỏ để bạn nhìn rõ việc cần làm trong học kỳ.</p><div className="landing-intro-cta"><button className="landing-primary" data-landing-action="intro-start" onClick={onStart}>Bắt đầu ngay<ArrowRight size={18}/></button><button className="landing-secondary" data-landing-action="intro-demo" onClick={onExplore}>Xem thử bản demo<ArrowUpRight size={17}/></button></div></div>
    <article className="landing-feature-row"><ActivityPicture/><div className="landing-feature-copy"><span className="landing-feature-index">01 / KHÁM PHÁ</span><h3>Đừng bỏ lỡ<br/>điều đáng tham gia.</h3><p>Tìm hoạt động theo tiêu chí ĐRL, xem nội dung tóm tắt và mở thông báo gốc để kiểm tra điều kiện trước khi đăng ký.</p><a href="#landing-how">Cùng bắt đầu<ArrowRight size={16}/></a></div></article>
    <article className="landing-feature-row feature-reversed"><CalendarPicture/><div className="landing-feature-copy"><span className="landing-feature-index">02 / SẮP XẾP</span><h3>Một lịch học.<br/>Ít rối hơn.</h3><p>Mang thời khóa biểu HCMUS về cạnh các hoạt động. Xem lịch tuần hoặc tháng để chủ động sắp xếp thời gian của mình.</p><span className="landing-feature-footnote"><FileJson size={15}/>Nhập dữ liệu từ file JSON bạn tự xuất.</span></div></article>
    <article className="landing-feature-row"><GoalPicture/><div className="landing-feature-copy"><span className="landing-feature-index">03 / TIẾN BỘ</span><h3>Không cần vội.<br/>Chỉ cần biết mình đang tiến.</h3><p>Đặt mục tiêu phù hợp, theo dõi tiến độ và tìm hoạt động cho những tiêu chí còn thiếu. Từng việc nhỏ sẽ giúp kế hoạch rõ ràng hơn.</p><span className="landing-feature-footnote">Điểm dự kiến chỉ hỗ trợ lập kế hoạch, không phải điểm chính thức.</span></div></article>
   </section>
   <section className="landing-how" id="landing-how" aria-labelledby="landing-how-title"><div className="landing-width"><div className="landing-section-intro"><span className="landing-eyebrow">BẮT ĐẦU THEO NHỊP CỦA BẠN</span><h2 id="landing-how-title" tabIndex={-1}>Ba bước nhỏ.<br/>Một học kỳ chủ động hơn.</h2></div><ol className="landing-how-grid"><li><span className="landing-how-icon"><FileJson size={26}/><i>1</i></span><h3>Mang dữ liệu về</h3><p>Cập nhật hồ sơ hoặc nhập JSON từ HCMUS. Bạn tự giữ quyền đăng nhập cổng trường.</p></li><li><span className="landing-how-icon"><Compass size={26}/><i>2</i></span><h3>Chọn điều phù hợp</h3><p>Khám phá hoạt động, xem lịch và đọc kỹ thông báo gốc trước khi tham gia.</p></li><li><span className="landing-how-icon"><Target size={26}/><i>3</i></span><h3>Theo dõi từng bước</h3><p>Đặt mục tiêu ĐRL, đánh dấu hoạt động đã tham gia và chủ động cập nhật tiến độ.</p></li></ol><div className="landing-data-note"><ShieldCheck size={21}/><div><strong>Rõ ràng ngay từ đầu.</strong><p>Đăng nhập để lưu riêng hồ sơ và dữ liệu học tập. Bạn vẫn có thể khám phá hoạt động mà không cần đăng nhập.</p></div></div></div></section>
   <section className="landing-final-cta landing-width" aria-labelledby="landing-ready"><Whale className="landing-final-whale"/><span className="landing-eyebrow">BUDDY SẴN SÀNG RỒI</span><h2 id="landing-ready">Còn bạn, mình bắt đầu nhé?</h2><p>Một học kỳ mới. Một người bạn đồng hành mới.</p><button className="landing-primary" data-landing-action="footer-start" onClick={onStart}>Bắt đầu cùng Buddy<ArrowRight size={18}/></button><button className="landing-final-guest" data-landing-action="footer-guest" onClick={onExplore}>Mình muốn khám phá trước</button></section>
  </main>
  <footer className="landing-footer"><div className="landing-width"><span className="landing-footer-brand"><Waves size={22}/>ĐRL Buddy</span><p>Công cụ hỗ trợ sinh viên, không thay thế thông báo hoặc điểm chính thức của trường.</p><a href="#landing-top">Lên đầu trang ↑</a></div></footer>
 </div>;
}
