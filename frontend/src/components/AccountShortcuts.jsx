import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { UserRound, ContactRound, FileJson } from 'lucide-react';

const ITEMS = [['account-profile', ContactRound], ['account-sync', FileJson], ['account-login', UserRound]];
const valid = id => ITEMS.some(([key]) => key === id);
/** Real anchors with a measured, wrapping-safe selection pill. No data writes. */
export default function AccountShortcuts({ signedIn }) {
  const [active, setActive] = useState('account-profile');
  const [pill, setPill] = useState(null);
  const nav = useRef(null);
  const target = useRef(null);
  const timer = useRef(null);
  const intent = useRef(null);
  useLayoutEffect(() => {
    let alive = true;
    const measure = () => {
      const link = nav.current?.querySelector(`a[href="#${active}"]`);
      if (!alive || !link) return;
      const next = { x: link.offsetLeft, y: link.offsetTop, width: link.offsetWidth, height: link.offsetHeight };
      setPill(previous => previous && Object.keys(next).every(key => next[key] === previous[key]) ? previous : next);
    };
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    if (nav.current) { observer?.observe(nav.current); nav.current.querySelectorAll('a').forEach(el => observer?.observe(el)); }
    document.fonts?.ready.then(measure);
    return () => { alive = false; observer?.disconnect(); };
  }, [active, signedIn]);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const sections = ITEMS.map(([id]) => document.getElementById(id));
    const updateSpy = () => {
      frame = 0;
      if (target.current) { setActive(target.current); return; }
      if (intent.current && (intent.current.y === null || Math.abs(scrollY - intent.current.y) < 2)) {
        intent.current.y = scrollY; setActive(intent.current.id); return;
      }
      const line = Math.min(160, innerHeight * .25);
      const [profile, sync, login] = sections.map(section => section?.getBoundingClientRect());
      if (!login || !profile || !sync) return;
      if (login.top <= line) { intent.current = null; setActive('account-login'); return; }
      if (profile.top > line) { intent.current=null;setActive('account-profile');return; }
      // Side-by-side profile/sync share a vertical position: retain the last
      // explicit choice there, but never retain it over the security section below.
      if (Math.abs(profile.top - sync.top) < 3) {
        setActive(previous => previous === 'account-sync' ? previous : 'account-profile');
      } else {
        setActive(sync.top <= line || (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) ? 'account-sync' : 'account-profile');
      }
    };
    const scheduleSpy = () => { if (!frame) frame = requestAnimationFrame(updateSpy); };
    const syncHash = () => { const id = location.hash.slice(1); if (valid(id)) { intent.current = { id, y: scrollY }; setActive(id); } };
    const finish = () => { clearTimeout(timer.current); target.current = null; if (intent.current) intent.current.y = scrollY; scheduleSpy(); };
    const scrolling = () => { if (target.current) { clearTimeout(timer.current); timer.current = setTimeout(finish, 160); } scheduleSpy(); };
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleSpy) : null;
    sections.filter(Boolean).forEach(section => observer?.observe(section));
    window.addEventListener('resize', scheduleSpy);
    scheduleSpy();
    const stop = () => { if (target.current) window.scrollTo({ top: scrollY, behavior: 'instant' }); finish(); };
    const interrupt = event => {
      if (event.type !== 'keydown' || ['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) stop();
    };
    const preference = () => {
      if (!target.current) return;
      let motion = true;
      try { motion = JSON.parse(localStorage.getItem('drl_settings') || '{}').pageAnim !== false; } catch { /* default on */ }
      if (!motion || media.matches) {
        document.getElementById(target.current)?.scrollIntoView({ behavior: 'instant', block: 'start' }); finish();
      }
    };
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('scroll', scrolling, { passive: true });
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('keydown', interrupt);
    window.addEventListener('settings:changed', preference);
    media.addEventListener('change', preference);
    return () => {
      stop(); cancelAnimationFrame(frame); observer?.disconnect();
      window.removeEventListener('resize', scheduleSpy);
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('scroll', scrolling); window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt); window.removeEventListener('keydown', interrupt);
      window.removeEventListener('settings:changed', preference); media.removeEventListener('change', preference);
    };
  }, []);
  const navigate = (event, id) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault(); intent.current = { id, y: null }; setActive(id);
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    let motion = true;
    try { motion = JSON.parse(localStorage.getItem('drl_settings') || '{}').pageAnim !== false; } catch { /* default on */ }
    const smooth = motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.current = smooth ? id : null;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
    clearTimeout(timer.current); timer.current = setTimeout(() => { target.current = null; if (intent.current) intent.current.y = scrollY; }, 180);
  };
  return <nav ref={nav} className="account-shortcuts" aria-label="Mục trong tài khoản">
    {pill && <span className="account-shortcut-indicator" aria-hidden="true" style={{ width: pill.width, height: pill.height, transform: `translate(${pill.x}px,${pill.y}px)` }} />}
    {ITEMS.map(([id, Icon]) => <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} onClick={event => navigate(event, id)}><Icon size={15} aria-hidden="true" />{id === 'account-login' ? signedIn ? 'Tài khoản & bảo mật' : 'Đăng nhập / Đăng ký' : id === 'account-profile' ? 'Hồ sơ sinh viên' : 'Đồng bộ HCMUS'}</a>)}
  </nav>;
}
