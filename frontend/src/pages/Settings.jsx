import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext.jsx';
import { api, loadSettings, saveSettings } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import InteractiveWhale from '../components/InteractiveWhale.jsx';
import { Sun, Moon, Monitor, Palette, Sparkles, Info, Save, Settings as SettingsIcon, UserRound, Waves, RotateCcw, ShieldCheck, KeyRound, ArrowUpRight, ChevronDown, Check } from 'lucide-react';

const ROLES = [
  ['warehouse', 'Thủ kho'], ['crawler', 'Dò tín hiệu'], ['ingest', 'Lập trình viên'],
  ['schedule', 'Quản lý thời gian'], ['pathway', 'Nhà thám hiểm'], ['criteria', 'Học giả'],
  ['ml', 'Nhà khoa học'], ['settings', 'Kỹ thuật viên'], ['account', 'Bạn đồng hành'],
];
const SETTINGS_SECTIONS = ['appearance', 'buddy', 'connections', 'ai'];

export default function Settings({ onOpenAccount, onMeetBuddy }) {
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const [ui, setUi] = useState(() => ({ pageAnim: loadSettings().pageAnim !== false, introSound: loadSettings().introSound !== false }));
  const [aiStatus, setAiStatus] = useState(null);
  useEffect(()=>{let active=true;api.get('/chat/config').then(v=>{if(active)setAiStatus(v);}).catch(()=>{if(active)setAiStatus({unavailable:true});});return()=>{active=false;};},[]);
  const [gid, setGid] = useState('');
  const [ready, setReady] = useState(false);
  const [gidBusy, setGidBusy] = useState(false);
  const [gidNotice, setGidNotice] = useState(null);
  const [role, setRole] = useState('settings');
  const [activeSection, setActiveSection] = useState('appearance');
  const anchorTarget = useRef(null);
  const scrollSettleTimer = useRef(null);
  useEffect(() => {
    const sections = SETTINGS_SECTIONS.map(id => document.getElementById(`settings-${id}`)).filter(Boolean);
    let frame = 0;
    const update = () => {
      frame = 0;
      const readingLine = Math.min(160, window.innerHeight * .25);
      // At the bottom two short sections can share the same clamped scroll
      // position. Honor an explicit anchor until the user actually scrolls away.
      const anchor = anchorTarget.current;
      if (anchor) {
        const target = sections.find(section => section.id === `settings-${anchor.id}`);
        const rect = target?.getBoundingClientRect();
        if (rect && (anchor.scrolling || (rect.bottom > 0 && rect.top < innerHeight)) && (anchor.scrolling || anchor.y === null || Math.abs(scrollY - anchor.y) < 2)) {
          if (!anchor.scrolling) anchor.y = scrollY;
          setActiveSection(anchor.id); return;
        }
        anchorTarget.current = null;
      }
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= readingLine) current = section;
      }
      // The final section may be too short to reach the reading line.
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) current = sections.at(-1);
      if (current) setActiveSection(current.id.replace('settings-', ''));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    sections.forEach(section => observer?.observe(section));
    const settle = () => {
      const anchor = anchorTarget.current;
      if (anchor) { anchor.scrolling = false; anchor.y = scrollY; }
      schedule();
    };
    const onScroll = () => {
      if (anchorTarget.current?.scrolling) {
        clearTimeout(scrollSettleTimer.current);
        scrollSettleTimer.current = setTimeout(settle, 160);
      }
      schedule();
    };
    const interrupt = event => {
      if (event.type === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) return;
      if (anchorTarget.current?.scrolling) {
        anchorTarget.current = null;
        clearTimeout(scrollSettleTimer.current);
        window.scrollTo({ top: scrollY, behavior: 'instant' });
        schedule();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('keydown', interrupt);
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame); observer?.disconnect();
      clearTimeout(scrollSettleTimer.current);
      if (anchorTarget.current?.scrolling) window.scrollTo({ top: scrollY, behavior: 'instant' });
      anchorTarget.current = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('keydown', interrupt);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
    };
  }, []);
  useEffect(() => {
    setGid(loadSettings().gid || localStorage.getItem('drl_gid') || '');
    api.get('/auth/config').then(c => { setReady(!!c.google_ready); if (c.google_client_id) setGid(c.google_client_id); }).catch(() => setGidNotice({ error: true, text: 'Chưa tải được trạng thái kết nối Google. Bạn có thể thử lại khi lưu cấu hình.' }));
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stopMotion = () => {
      const anchor = anchorTarget.current;
      if (!anchor?.scrolling || (ui.pageAnim && !media.matches)) return;
      const target = document.getElementById(`settings-${anchor.id}`);
      clearTimeout(scrollSettleTimer.current);
      if (target) window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + scrollY - 24), behavior: 'instant' });
      anchor.scrolling = false; anchor.y = scrollY;
    };
    stopMotion(); media.addEventListener('change', stopMotion);
    return () => media.removeEventListener('change', stopMotion);
  }, [ui.pageAnim]);
  const saveGoogle = async () => {
    const value = gid.trim();
    if (!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(value)) return setGidNotice({ error: true, text: 'Nhập OAuth Client ID loại Web, có đuôi .apps.googleusercontent.com, không phải Client Secret.' });
    setGidBusy(true); setGidNotice(null);
    try {
      const c = await api.post('/auth/google-config', { client_id: value });
      localStorage.setItem('drl_gid', value); saveSettings({ gid: value });
      setReady(!!c.google_ready);
      setGidNotice({ error: false, text: 'Đã lưu cấu hình Google. Bạn có thể đăng nhập tại trang Tài khoản.' });
    } catch (e) { setGidNotice({ error: true, text: e.message }); }
    finally { setGidBusy(false); }
  };
  const navigateSection = (event, id) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const target = document.getElementById(`settings-${id}`);
    if (!target) return;
    event.preventDefault();
    const motion = ui.pageAnim && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = Math.max(0, target.getBoundingClientRect().top + scrollY - 24);
    anchorTarget.current = { id, y: null, scrolling: motion };
    setActiveSection(id);
    if (location.hash !== `#settings-${id}`) history.pushState(null, '', `#settings-${id}`);
    target.focus({ preventScroll: true });
    window.scrollTo({ top, behavior: motion ? 'smooth' : 'instant' });
    clearTimeout(scrollSettleTimer.current);
    scrollSettleTimer.current = setTimeout(() => {
      if (anchorTarget.current?.id === id) {
        anchorTarget.current.scrolling = false; anchorTarget.current.y = scrollY;
      }
    }, 180);
  };
  const persistMotion = value => {
    saveSettings({ pageAnim: value }); setUi(current => ({ ...current, pageAnim: value }));
    window.dispatchEvent(new Event('settings:changed'));
  };
  const persistIntroSound = value => {
    saveSettings({ introSound: value }); setUi(current => ({ ...current, introSound: value }));
    window.dispatchEvent(new Event('settings:changed'));
  };
  return <div className="settings-page settings-redesign ocean-feature space-y-5">
    <PageHeader variant="settings" title="Cài đặt" subtitle="Chọn sắc màu, gặp các phiên bản Buddy và tinh chỉnh không gian của riêng bạn." icon={SettingsIcon} />
    <div className="settings-layout">
      <aside className="settings-rail">
        <span className="settings-rail-label">KHÔNG GIAN CỦA BẠN</span>
        <nav aria-label="Nhóm cài đặt">
          {[[ 'appearance', 'Giao diện', Palette ], [ 'buddy', 'Buddy & chuyển động', Waves ], [ 'connections', 'Đăng nhập', ShieldCheck ], [ 'ai', 'Trợ lý AI', Sparkles ]].map(([id, label, Icon]) => <a key={id} href={`#settings-${id}`} aria-current={activeSection === id ? 'location' : undefined} onClick={event => navigateSection(event, id)}><Icon size={16} /><span>{label}</span><ChevronDown size={13} /></a>)}
        </nav>
        <div className="settings-rail-account"><UserRound size={22} /><strong>Thông tin cá nhân?</strong><p>Quản lý hồ sơ & dữ liệu HCMUS tại Tài khoản.</p><button onClick={onOpenAccount}>Mở Tài khoản<ArrowUpRight size={15} /></button></div>
        <p className="settings-device-note"><ShieldCheck size={14} />Giao diện và cấu hình AI chỉ lưu trên trình duyệt này.</p>
      </aside>
      <div className="settings-sections">
        <section tabIndex={-1} id="settings-appearance" className="card settings-room">
          <RoomHeading number="01" title="Một sắc màu hợp với bạn" subtitle="Sáng rõ để tập trung, tối dịu để thư giãn." Icon={Palette} />
          <div role="group" aria-label="Chế độ giao diện" className="settings-theme-options settings-theme-gallery">
            {[[ 'light', 'Sáng', 'Trong trẻo & thoáng', Sun ], [ 'dark', 'Tối', 'Êm dịu & sâu lắng', Moon ], [ 'system', 'Hệ thống', 'Theo nhịp thiết bị', Monitor ]].map(([id, label, hint, Icon]) => <button key={id} type="button" aria-label={label} aria-pressed={theme === id} onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setTheme(id, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }} className={`settings-theme-choice preview-${id}`}><span className="settings-mini-window" aria-hidden="true"><i /><span><b /><b /><b /></span></span><span className="settings-theme-label"><Icon size={14} />{label}<span className="settings-choice-check" aria-hidden="true">{theme === id && <Check size={13} />}</span></span><small>{hint}</small></button>)}
          </div>
          <p className="settings-inline-note"><Check size={14} />Tự động lưu ngay khi chọn. Không cần bấm lưu.</p>
        </section>
        <section tabIndex={-1} id="settings-buddy" className="card settings-room">
          <RoomHeading number="02" title="Một Buddy, nhiều cá tính" subtitle="Mỗi góc nhỏ có một bộ đồ và nhịp chuyển động riêng." Icon={Waves} />
          <div className="settings-buddy-studio">
            <div className="settings-mascot-stage" data-preview-role={role}><span className="settings-stage-orbit" aria-hidden="true" /><InteractiveWhale key={role} compact role={role} motion={ui.pageAnim} /><span className="settings-stage-caption">{ROLES.find(([id]) => id === role)?.[1]}</span></div>
            <div className="settings-role-picker" role="group" aria-label="Xem thử ngoại hình Buddy">{ROLES.map(([id, label]) => <button key={id} aria-pressed={role === id} onClick={() => setRole(id)}>{label}{role === id && <Check size={13} />}</button>)}<p>Chọn để xem thử, không thay nhân vật của các trang. Chạm Buddy để xem phản hồi.</p></div>
          </div>
          <div className="settings-motion-control"><div><strong>Chuyển động mượt</strong><p>Buddy cử động, chuyển trang và phản hồi khi thao tác. Tôn trọng chế độ giảm chuyển động của thiết bị.</p></div><button type="button" role="switch" aria-checked={ui.pageAnim} aria-label="Chuyển động mượt" onClick={() => persistMotion(!ui.pageAnim)} className="settings-switch"><i /></button></div>
          <div className="settings-motion-control"><div><strong>Tiếng bong bóng chào mừng</strong><p>Tự bật mỗi khi bong bóng chào mừng xuất hiện. Nếu bị chặn, bấm/chạm để nghe. Các thao tác khác vẫn im lặng.</p></div><button type="button" role="switch" aria-checked={ui.introSound} aria-label="Tiếng bong bóng chào mừng" onClick={() => persistIntroSound(!ui.introSound)} className="settings-switch"><i /></button></div>
          <button className="settings-text-action" onClick={onMeetBuddy}><RotateCcw size={14} />Gặp lại Buddy ở Tổng quan<ArrowUpRight size={14} /></button>
        </section>
        <section tabIndex={-1} id="settings-connections" className="card settings-room">
          <RoomHeading number="03" title="Đăng nhập, thật đơn giản" subtitle="Tài khoản và mật khẩu của ĐRL Buddy, hoặc Google trực tiếp." Icon={ShieldCheck} />
          <div className="settings-login-status"><span className="settings-google-letter" aria-hidden="true">G</span><div><strong>Google Sign-In</strong><p>Đăng nhập bằng tài khoản Google của bạn.</p></div><span className={`settings-status-pill ${ready ? 'is-ready' : ''}`}><i />{ready ? 'Đã cấu hình' : 'Chưa cấu hình'}</span></div>
          <button className="btn btn-ghost settings-account-cta" onClick={onOpenAccount}><UserRound size={15} />Mở Tài khoản<ArrowUpRight size={14} /></button>
          <details className="settings-owner-config"><summary><KeyRound size={15} /><span>Cấu hình Google cho chủ website<small>Người dùng thông thường không cần thay đổi.</small></span><ChevronDown size={15} /></summary>
            <div className="feature-form grid gap-3">
              <p className="workspace-note">Dùng OAuth Client ID loại Web. Trong Google Cloud, thêm <code>{window.location.origin}</code> vào Authorized JavaScript origins. Không cần Client Secret.</p>
              <label className="fld">Google Client ID<input className="input" aria-label="Google Client ID" placeholder="123456789-xxxx.apps.googleusercontent.com" value={gid} onChange={e => { setGid(e.target.value); setGidNotice(null); }} autoComplete="off" spellCheck={false} /></label>
              <button className="btn btn-primary" disabled={gidBusy} onClick={saveGoogle}><Save size={15} />{gidBusy ? 'Đang lưu…' : 'Lưu Google Client ID'}</button>
              <p className="workspace-note">Trên Render, đặt biến môi trường GOOGLE_CLIENT_ID để giữ cấu hình qua các lần deploy. Giá trị này được ưu tiên hơn cấu hình trong database.</p>
            </div>
          </details>
          {gidNotice && <p role={gidNotice.error ? 'alert' : 'status'} className={gidNotice.error ? 'msg-err' : 'msg-ok'}>{gidNotice.text}</p>}
        </section>
        <section tabIndex={-1} id="settings-ai" className="card settings-room">
          <RoomHeading number="04" title="Trợ lý Sóng luôn bên bạn" subtitle="AI do quản trị viên cấu hình trên máy chủ. Bạn chỉ cần mở chat và đặt câu hỏi." Icon={Sparkles} />
          <div className="settings-login-status"><span className="workspace-icon"><Sparkles size={22}/></span><div><strong>{!aiStatus?'Đang kiểm tra…':aiStatus.unavailable?'Chưa kiểm tra được kết nối':aiStatus.ready?aiStatus.mode==='LOCAL_LOOKUP'?'Tra cứu cục bộ':'AI máy chủ đã được cấu hình':'AI chưa được kết nối'}</strong><p>Không cần chọn mô hình, nhập API key hay lưu khóa trên trình duyệt.</p></div></div>
          <div className="settings-ai-help"><div><strong>Bắt đầu thật đơn giản</strong><p>Mở Hỏi Sóng ở góc dưới bên phải, chọn hướng dẫn ứng dụng hoặc hỏi từ kho hoạt động, rồi nhập câu hỏi của bạn.</p></div><div><strong>Bạn luôn là người quyết định</strong><p>Sóng chỉ đọc và giải thích; không tự đăng ký, đánh dấu tham gia hay thay đổi điểm. Hãy đối chiếu câu trả lời với bài gốc và quy chế.</p></div></div>
          <p className="workspace-note">Câu hỏi chỉ được gửi khi bạn bấm Gửi trong Hỏi Sóng. Nếu AI chưa sẵn sàng, quản trị viên sẽ thiết lập kết nối; bạn vẫn sử dụng được các tính năng khác.</p>
        </section>
        <footer className="settings-footer"><Info size={17} /><div><strong>ĐRL Buddy · Bạn đồng hành rèn luyện</strong><p>Phát triển bởi Huy. AI gợi ý, sinh viên quyết định. Điểm dự kiến không thay thế điểm chính thức.</p></div></footer>
      </div>
    </div>
  </div>;
}
function RoomHeading({ number, title, subtitle, Icon }) {
  return <header className="settings-room-heading"><span className="settings-room-icon"><WorkspaceStickerIcon kind={({"01":"settings","02":"pathway","03":"account","04":"crawler"})[number]||"settings"}/></span><div><span className="settings-room-number">TÙY CHỈNH {number}</span><h2>{title}</h2><p>{subtitle}</p></div></header>;
}
