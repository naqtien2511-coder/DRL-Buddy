import { useLayoutEffect, useRef, useState } from "react";
import SidebarIcon from "./SidebarIcon.jsx";
import { CircleHelp } from "lucide-react";

const NAV = [
  { id: "dashboard", label: "Tổng quan" },
  { id: "crawler", label: "Thu thập tự động" },
  { id: "ingest", label: "Thu thập OSA" },
  { id: "warehouse", label: "Kho hoạt động" },
  { id: "schedule", label: "Thời khóa biểu" },
  { id: "pathway", label: "Lộ trình tối ưu" },
  { id: "criteria", label: "Quy chế ĐRL" },
  { id: "ml", label: "Đánh giá ML" },
  { id: "settings", label: "Cài đặt" },
];

/** Compact whale mark with an animated, local SVG waterspout. */
function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="brand-whale">
        <g className="whale-spout" fill="none" stroke="#a5f3fc" strokeWidth="2.8" strokeLinecap="round">
          <path d="M39 26V16c0-4-3-6-6-5" />
          <path d="M39 23v-7c0-5 4-8 8-6" />
          <path d="M39 23v-9" />
        </g>
        <g fill="#a5f3fc" className="whale-droplets">
          <circle className="whale-drop drop-left" cx="39" cy="25" r="2" />
          <circle className="whale-drop drop-top" cx="39" cy="25" r="1.6" />
          <circle className="whale-drop drop-right" cx="39" cy="25" r="2.1" />
        </g>
        <path d="M18 37C8 36 5 30 7 24c4 0 7 2 9 6 0-6 3-10 8-12 3 7 1 13-4 18" fill="#bae6fd" />
        <path d="M16 35c4 3 7 2 10-3 4-7 10-9 17-7 10 2 15 9 14 17-1 9-9 14-20 14-12 0-20-7-21-21Z" fill="#f0fdff" />
        <path d="M20 43c6 5 14 6 23 4 6-1 10-4 14-7v2c-1 9-9 14-20 14-8 0-14-4-17-10Z" fill="#a5e5f5" />
        <path d="M32 42c0 7 3 10 9 10-1-5-3-8-7-10" fill="#38bdf8" />
        <circle cx="48" cy="35" r="2.3" fill="#075985" />
        <circle cx="48.6" cy="34.4" r=".7" fill="white" />
        <path d="M48 43q3 2 6-1" fill="none" stroke="#075985" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="51.5" cy="39.5" rx="2.1" ry="1.1" fill="#7dd3fc" />
      </svg>
    </span>
  );
}

export default function Sidebar({ tab, onNav, motion = true, onHelp }) {
  const listRef = useRef(null);
  const buttonsRef = useRef({});
  const [pill, setPill] = useState({ top: 0, height: 60, ready: false });

  useLayoutEffect(() => {
    const list = listRef.current;
    const selected = buttonsRef.current[tab];
    if (!list || !selected) { setPill(prev => ({ ...prev, ready: false })); return; }
    const measure = () => {
      if (!list.getBoundingClientRect().width) return;
      const next = { top: selected.offsetTop, height: selected.offsetHeight, ready: true };
      setPill(prev => prev.top === next.top && prev.height === next.height && prev.ready ? prev : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(selected);
    return () => observer.disconnect();
  }, [tab]);

  return (
    <aside className="sidebar-shell fixed left-0 top-0 z-40 flex h-screen w-[264px] flex-col border-r border-line bg-white lg:translate-x-0 max-lg:hidden">
      {/* Thương hiệu: bấm → trang chủ (Tổng quan) */}
      <button
        onClick={() => onNav("dashboard")}
        className="sidebar-brand group flex shrink-0 items-center gap-3 px-5 pb-5 pt-7 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-500"
        title="Về trang chủ"
        aria-label="ĐRL Buddy, về trang chủ"
      >
        <BrandMark />
        <span className="min-w-0 leading-tight">
          <span className="brand-name block text-[22px] font-extrabold tracking-tight text-ink">
            ĐRL Buddy
          </span>
          <span className="brand-tagline block text-[11px] font-bold leading-snug text-muted">
            Nhắc nhẹ hoạt động,<br />gom trọn điểm rèn luyện
          </span>
        </span>
      </button>

      <nav className="sidebar-nav-scroll flex-1 overflow-y-auto px-3 py-4" aria-label="Điều hướng chính">
        <div ref={listRef} className="sidebar-nav-list relative isolate flex flex-col gap-1" data-motion={motion}>
          <span
            className="sidebar-active-pill pointer-events-none absolute inset-x-0 top-0 rounded-xl"
            aria-hidden="true"
            style={{ transform: `translate3d(0, ${pill.top}px, 0)`, height: pill.height, visibility: pill.ready ? "visible" : "hidden" }}
          />
        {NAV.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              ref={el => { buttonsRef.current[item.id] = el; }}
              data-nav-id={item.id}
              aria-current={active ? "page" : undefined}
              onClick={() => onNav(item.id)}
              className={`sidebar-nav-item relative z-10 group flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-left text-[15px] font-extrabold transition-colors duration-200 ${
                active
                  ? "nav-selected text-ocean-deep"
                  : "text-slate-600 hover:bg-ice hover:text-ocean"
              }`}
            >
              <span className="nav-art-wrap shrink-0" aria-hidden="true"><SidebarIcon name={item.id} /></span>
              <span className="nav-label inline-block transition-transform duration-200 group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5">{item.label}</span>
            </button>
          );
        })}
        </div>
      </nav>
      <button type="button" className="account-tutorial-launcher tutorial-launcher-desktop" onClick={onHelp} aria-label="Mở hướng dẫn bắt đầu"><CircleHelp size={18} aria-hidden="true" />Hướng dẫn bắt đầu</button>
    </aside>
  );
}
