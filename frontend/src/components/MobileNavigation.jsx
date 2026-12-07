import { useEffect, useRef, useState } from 'react';
import { Home, Archive, CalendarDays, UserRound, Menu, X, Radar, FileUp, Route, BookOpen, ChartNoAxesCombined, Settings, CircleHelp, ChevronRight } from 'lucide-react';
import { NAV_ITEMS } from './navigationItems.mjs';

const PRIMARY = [
  {id:'dashboard', label:'Trang chủ', Icon:Home},
  {id:'warehouse', label:'Hoạt động', Icon:Archive},
  {id:'schedule', label:'Lịch học', Icon:CalendarDays},
  {id:'account', label:'Tài khoản', Icon:UserRound},
];
const ICONS = {journey:Route,dashboard:Home,warehouse:Archive,schedule:CalendarDays,account:UserRound,crawler:Radar,ingest:FileUp,pathway:Route,criteria:BookOpen,ml:ChartNoAxesCombined,settings:Settings};
const ALL = [...NAV_ITEMS, {id:'account',label:'Tài khoản & đồng bộ'}];

/** Persistent mobile routes plus a real, keyboard-accessible all-sections sheet.
 * Uses the same App navigation as desktop; no reload, auth or data writes. */
export default function MobileNavigation({tab,onNav,onHelp}) {
  const menu = useRef(null), trigger = useRef(null);
  const [open,setOpen] = useState(false);
  const close = () => { menu.current?.close(); setOpen(false); };
  useEffect(() => {
    const media = matchMedia('(min-width:1024px)');
    const resize = () => { if (media.matches) close(); };
    media.addEventListener('change',resize);
    return () => { media.removeEventListener('change',resize); menu.current?.close(); };
  },[]);
  const navigate = id => { close(); onNav(id); window.scrollTo({top:0,behavior:'instant'}); };
  const moreActive = !PRIMARY.some(item=>item.id===tab);
  return <>
    <nav className="mobile-navigation" aria-label="Điều hướng trên điện thoại">
      {PRIMARY.map(({id,label,Icon})=><button type="button" key={id} data-mobile-nav={id} aria-current={tab===id?'page':undefined} className={tab===id?'is-active':''} onClick={()=>navigate(id)}><Icon size={21} aria-hidden="true" /><span>{label}</span></button>)}
      <button type="button" ref={trigger} data-mobile-nav="more" className={open||moreActive?'is-active':''} aria-current={moreActive?'page':undefined} aria-label="Thêm mục điều hướng" aria-haspopup="dialog" aria-expanded={open} aria-controls="mobile-navigation-menu" onClick={()=>{if(!menu.current.open){menu.current.showModal();setOpen(true);}}}><Menu size={21} aria-hidden="true" /><span>Thêm</span></button>
    </nav>
    <dialog ref={menu} id="mobile-navigation-menu" className="mobile-navigation-sheet" aria-labelledby="mobile-menu-title" onClose={()=>setOpen(false)} onClick={event=>{
      if(event.target!==menu.current)return;
      const r=event.target.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
    }} onKeyDown={event=>{
      if(event.key!=='Tab'||event.altKey||event.ctrlKey||event.metaKey)return;
      const buttons=[...menu.current.querySelectorAll('button:not(:disabled)')];
      const first=buttons[0],last=buttons.at(-1);
      if(event.shiftKey&&(document.activeElement===first||document.activeElement===menu.current)){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===menu.current)){event.preventDefault();first?.focus();}
    }}>
      <header><div><span>ĐRL BUDDY</span><h2 id="mobile-menu-title">Bạn muốn mở mục nào?</h2></div><button type="button" aria-label="Đóng menu điều hướng" onClick={close}><X size={20} aria-hidden="true" /></button></header>
      <nav className="mobile-menu-grid" aria-label="Tất cả các mục">{ALL.map(({id,label})=>{const Icon=ICONS[id];return <button type="button" key={id} data-mobile-menu={id} aria-current={tab===id?'page':undefined} className={tab===id?'is-active':''} onClick={()=>navigate(id)}><Icon size={20} aria-hidden="true" /><span>{label}</span></button>;})}</nav>
      <footer><button type="button" className="account-tutorial-launcher" aria-label="Mở hướng dẫn bắt đầu" onClick={()=>{close();requestAnimationFrame(()=>{trigger.current?.focus();onHelp();});}}><CircleHelp size={18} aria-hidden="true" /><span>Hướng dẫn bắt đầu</span><ChevronRight size={16} aria-hidden="true" /></button></footer>
    </dialog>
  </>;
}
