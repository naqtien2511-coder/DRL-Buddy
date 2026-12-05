import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, Waves, FileJson, Target, Moon, Sun } from 'lucide-react';
import AuthCard from '../components/AuthCard.jsx';
import Whale from '../components/Whale.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

/** A focused, first-party login surface. AuthCard still owns real auth requests. */
export default function Login({ user, onClose, onOpenAccount, onAuthChange }) {
 const [mode,setMode]=useState('login');
 const heading=useRef(null);
 const {resolvedTheme,setTheme}=useTheme();
 useEffect(()=>{const title=document.title;document.title='Đăng nhập · ĐRL Buddy';heading.current?.focus({preventScroll:true});return()=>{document.title=title;};},[]);
 useEffect(()=>{const escape=e=>{if(e.key==='Escape'){e.preventDefault();onClose();}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[onClose]);
 return <main className="buddy-login" data-page="login">
  <header className="login-topbar">
   <button className="login-back" aria-label="Quay lại" onClick={onClose}><ArrowLeft size={18}/><span>Quay lại</span></button>
   <span className="login-wordmark"><Waves size={25}/>ĐRL Buddy</span>
   <div className="login-top-actions"><button className="login-theme" aria-label={resolvedTheme==='dark'?'Bật giao diện sáng':'Bật giao diện tối'} onClick={()=>setTheme(resolvedTheme==='dark'?'light':'dark')}>{resolvedTheme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button><button className="login-mode-switch" onClick={()=>setMode(v=>v==='login'?'register':'login')}>{mode==='login'?'Đăng ký':'Đăng nhập'}<ArrowRight size={15}/></button></div>
  </header>
  <div className="login-stage">
   <section className="login-story" aria-labelledby="login-welcome">
    <div className="login-ocean-art"><span className="login-orbit orbit-one"/><span className="login-orbit orbit-two"/><span className="login-art-tag tag-file"><FileJson size={20}/><span>Dữ liệu gọn gàng</span></span><Whale className="login-whale"/><span className="login-art-tag tag-goal"><Target size={20}/><span>Mục tiêu rõ ràng</span></span><span className="login-art-dot dot-one"/><span className="login-art-dot dot-two"/></div>
    <span className="login-eyebrow">MỘT HỌC KỲ, CÓ BUDDY ĐỒNG HÀNH</span>
    <h1 id="login-welcome" ref={heading} tabIndex={-1}>Chào bạn,<br/> mình cùng tiến nhé<span>!</span></h1>
    <p>Gom hoạt động, sắp lịch học và từng bước chạm mục tiêu điểm rèn luyện của bạn.</p>
    <div className="login-story-note"><span/><span>Nhẹ một chút việc. Thêm một chút an tâm.</span></div>
   </section>
   <section className="login-form-panel" aria-label="Đăng nhập ĐRL Buddy">
    <span className="login-form-kicker"><Waves size={18}/>GÓC NHỎ CỦA BẠN</span>
    <AuthCard key={user?.id || 'guest'} standalone initialMode={mode} user={user} onAuthChange={onAuthChange}/>
    <p className="login-privacy"><ShieldCheck size={17}/><span>Chỉ dùng tài khoản ĐRL Buddy hoặc Google đã cấu hình. Không nhập mật khẩu cổng HCMUS tại đây.</span></p>
    <button className="login-guest" onClick={onOpenAccount}>Chưa đăng nhập? Vẫn có thể mở hồ sơ & nhập JSON<ArrowRight size={16}/></button>
   </section>
  </div>
  <footer className="login-footer"><span>ĐRL Buddy · Người bạn nhỏ của học kỳ</span><span>Hồ sơ và dữ liệu học tập hiện dùng chung trên máy chủ, chưa tách riêng theo tài khoản.</span></footer>
 </main>;
}
