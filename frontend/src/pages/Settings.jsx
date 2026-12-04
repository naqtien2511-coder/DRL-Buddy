import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { api, loadSettings, saveSettings } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { Sun, Moon, Monitor, Palette, Sparkles, Info, Save, Flame, Settings as SettingsIcon, UserRound, Waves, RotateCcw, ShieldCheck, SlidersHorizontal, KeyRound, ChevronDown } from "lucide-react";

export default function Settings({ onOpenAccount, onMeetBuddy }) {
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const [ui, setUi] = useState({ pageAnim: true });
  const [ai, setAi] = useState({ provider: "GEMINI", api_key: "", model: "" });
  const [gid, setGid] = useState("");
  const [gidBusy, setGidBusy] = useState(false);
  const [gidNotice, setGidNotice] = useState(null);
  const [fb, setFb] = useState({
    configured: false,
    api_key: "",
    auth_domain: "",
    project_id: "",
  });
  const [fbBusy, setFbBusy] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    setUi({ pageAnim: s.pageAnim !== false });
    setAi({
      provider: s.ai?.provider || "GEMINI",
      api_key: s.ai?.api_key || "",
      model: s.ai?.model || "",
    });
    setGid(s.gid || localStorage.getItem("drl_gid") || "");
    api.get("/auth/config").then(c => { if (c.google_client_id) setGid(c.google_client_id); }).catch(() => undefined);
    api
      .get("/auth/firebase-config")
      .then(setFb)
      .catch(() => undefined);
  }, []);

  const saveGoogle = async () => {
    const value = gid.trim();
    if (!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(value)) {
      setGidNotice({error:true, text:'Nhập OAuth Client ID loại Web, có đuôi .apps.googleusercontent.com, không phải Client Secret.'}); return;
    }
    setGidBusy(true); setGidNotice(null);
    try {
      await api.post('/auth/google-config', {client_id:value});
      localStorage.setItem('drl_gid',value); saveSettings({gid:value});
      setGidNotice({error:false,text:'Đã lưu Client ID trên máy chủ. Bạn có thể quay lại Tài khoản để đăng nhập Google.'});
    } catch (e) { setGidNotice({error:true,text:e.message}); }
    finally { setGidBusy(false); }
  };

  const saveFb = async () => {
    if (!fb.api_key.trim() || !fb.auth_domain.trim()) {
      toast("Cần ít nhất apiKey và authDomain", "err");
      return;
    }
    setFbBusy(true);
    try {
      const r = await api.post("/auth/firebase-config", {
        api_key: fb.api_key.trim(),
        auth_domain: fb.auth_domain.trim(),
        project_id: fb.project_id.trim(),
      });
      setFb(r);
      toast("Đã lưu cấu hình Firebase", "ok");
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setFbBusy(false);
    }
  };

  const persistUi = (patch) => {
    const next = saveSettings(patch);
    setUi({ pageAnim: next.pageAnim !== false });
    window.dispatchEvent(new Event("settings:changed"));
  };

  const saveAi = () => {
    saveSettings({ ai: { ...ai, model: ai.model || "" } });
    toast("Đã lưu cấu hình AI (localStorage)", "ok");
  };

  return (
    <div className="settings-page ocean-feature space-y-5">
      <PageHeader variant="settings" title="Cài đặt" subtitle="Một góc nhỏ để ĐRL Buddy trở thành người bạn hợp với bạn hơn." icon={SettingsIcon} />
      <nav className="settings-shortcuts" aria-label="Nhóm cài đặt">
        {[{ id: "appearance", title: "Giao diện", Icon: Palette }, { id: "ai", title: "Trợ lý AI", Icon: Sparkles }, { id: "firebase", title: "Kết nối", Icon: ShieldCheck }].map(({ id, title, Icon }) => <a key={id} href={`#settings-${id}`}><Icon size={14} aria-hidden="true" />{title}</a>)}
      </nav>
      <section id="settings-appearance" className="card feature-surface settings-panel p-5 sm:p-6">
        <header className="workspace-heading"><span className="workspace-icon profile-icon"><Palette size={22} aria-hidden="true" /></span><div><h2>Đại dương theo cách của bạn</h2><p>Màu sắc và chuyển động phù hợp với nhịp của bạn.</p></div><span className="workspace-chip">Tự động lưu</span></header>
        <div className="settings-appearance-grid mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="settings-field-title">Chế độ giao diện</h3>
            <div role="group" aria-label="Chế độ giao diện" className="settings-theme-options mt-3 grid grid-cols-3 gap-3">
              {[{ id: "light", title: "Sáng", Icon: Sun }, { id: "dark", title: "Tối", Icon: Moon }, { id: "system", title: "Hệ thống", Icon: Monitor }].map(({ id, title, Icon }) => <button key={id} type="button" aria-pressed={theme === id} onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setTheme(id, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }} className={`settings-theme-choice preview-${id}`}><span className="settings-mini-window" aria-hidden="true"><i /><span><b /><b /><b /></span></span><span className="settings-theme-label"><Icon size={13} />{title}</span><span className="settings-choice-dot" aria-hidden="true" /></button>)}
            </div>
            <p className="workspace-note settings-theme-hint">Chọn Hệ thống để tự chuyển theo thiết bị. Các tùy chọn được lưu trên trình duyệt này.</p>
          </div>
          <div className="settings-toggles">
            <SettingsToggle label="Chuyển động mượt" hint="Ô chọn trượt nhẹ, nội dung hiện dần và banner có sóng biển." on={ui.pageAnim} onChange={v => persistUi({ pageAnim: v })} />
            <p className="workspace-note px-1">Buddy luôn tôn trọng chế độ giảm chuyển động của thiết bị.</p>
          </div>
        </div>
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="card feature-surface settings-account-redirect p-5 sm:p-6">
          <header className="workspace-heading"><span className="workspace-icon profile-icon"><UserRound size={22} aria-hidden="true" /></span><div><h2>Tài khoản & dữ liệu</h2><p>Đăng nhập, hồ sơ sinh viên và đồng bộ HCMUS.</p></div></header>
          <p className="workspace-note mt-5">Các thông tin cá nhân được tập trung ở Tài khoản. Bạn cũng có thể mở nhanh bằng nút ở góc phải màn hình.</p>
          <button className="btn btn-primary mt-5" onClick={onOpenAccount}><UserRound size={15} aria-hidden="true" />Mở Tài khoản</button>
        </section>
        <section className="card feature-surface settings-buddy-panel p-6">
          <span className="settings-buddy-emblem" aria-hidden="true"><Waves size={27} /></span>
          <span className="feature-eyebrow">LÀM QUEN VỚI BUDDY</span>
          <h2>Một người bạn nhỏ,<br />một đại dương động lực.</h2>
          <p>Mỗi phiên tab, sóng biển và Buddy sẽ xuất hiện ngay trong banner Tổng quan. Chạm để chơi, nếu mình mệt thì cho mình nghỉ một chút nhé.</p>
          <button className="btn btn-primary" onClick={onMeetBuddy}><RotateCcw size={15} />Gặp lại Buddy</button>
          <span className="workspace-note">Xem lại hiệu ứng ngay trong banner, không mở màn hình chào riêng.</span>
        </section>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section id="settings-ai" className="card feature-surface settings-panel p-5 sm:p-6">
          <header className="workspace-heading"><span className="workspace-icon settings-ai-icon"><Sparkles size={22} /></span><div><h2>Trợ lý AI</h2><p>Kết nối nhà cung cấp bạn muốn sử dụng.</p></div></header>
          <div className="feature-form mt-5 grid gap-4">
            <label className="fld">Nhà cung cấp<select aria-label="Nhà cung cấp AI" className="input" value={ai.provider} onChange={e => setAi({ ...ai, provider: e.target.value })}>{["GEMINI", "OPENROUTER", "LOCAL"].map(p => <option key={p} value={p}>{p}</option>)}</select></label>
            <label className="fld">API key<input className="input font-mono" type="password" placeholder="Nhập API key của bạn" value={ai.api_key} onChange={e => setAi({ ...ai, api_key: e.target.value })} autoComplete="off" /></label>
            <label className="fld">Tên mô hình (tuỳ chọn)<input className="input" placeholder="Tên mô hình từ nhà cung cấp" value={ai.model} onChange={e => setAi({ ...ai, model: e.target.value })} /></label>
            <p className="settings-security-note"><KeyRound size={14} />API key được lưu trong localStorage trên trình duyệt, gửi kèm yêu cầu phân tích. Không nhập khóa trên thiết bị dùng chung.</p>
            <button className="btn btn-primary settings-save" onClick={saveAi}><Save size={15} />Lưu cấu hình AI</button>
          </div>
        </section>
        <section id="settings-firebase" className="card feature-surface settings-panel p-5 sm:p-6">
          <header className="workspace-heading"><span className="workspace-icon settings-firebase-icon"><Flame size={22} /></span><div><h2>Kết nối đăng nhập</h2><p>Firebase Authentication</p></div><span className={`settings-connection ${fb.configured ? "is-ready" : ""}`}><i />{fb.configured ? "Đã cấu hình" : "Chưa cấu hình"}</span></header>
          <div className="settings-connection-note"><ShieldCheck size={19} /><p>Khi Firebase được cấu hình, đăng ký email và đăng nhập Google đều dùng Firebase. Không cần Google Client ID riêng.</p></div>
          <div className="feature-form mt-5 grid gap-3 google-client-settings">
            <h3 className="settings-field-title">Google Sign-In trực tiếp</h3>
            <p className="workspace-note">Dùng OAuth Client ID loại Web nếu không dùng Firebase. Trong Google Cloud, thêm <code>{window.location.origin}</code> vào Authorized JavaScript origins. Không cần Client Secret.</p>
            <label className="fld">Google Client ID<input className="input" aria-label="Google Client ID" placeholder="123456789-xxxx.apps.googleusercontent.com" value={gid} onChange={e => { setGid(e.target.value); setGidNotice(null); }} autoComplete="off" spellCheck={false} /></label>
            <button className="btn btn-primary settings-save" onClick={saveGoogle} disabled={gidBusy}><Save size={15} />{gidBusy ? 'Đang lưu…' : 'Lưu Google Client ID'}</button>
            {gidNotice && <p role={gidNotice.error ? 'alert' : 'status'} className="workspace-note">{gidNotice.text}</p>}
            <p className="workspace-note">Đây là cấu hình của chủ website. Trên Render, nên đặt biến môi trường GOOGLE_CLIENT_ID để giữ cấu hình qua các lần deploy. Biến môi trường được ưu tiên hơn giá trị lưu trong database.</p>
          </div>
          <details className="settings-advanced" open={!fb.configured || undefined}>
            <summary><SlidersHorizontal size={15} />Cấu hình kết nối nâng cao<ChevronDown size={15} className="ml-auto" /></summary>
            <p className="workspace-note mt-4">Trong Firebase, vào Authentication → Sign-in method, bật Email/Password và Google, sau đó điền Web API Config.</p>
            <div className="feature-form mt-4 grid gap-4">
              <label className="fld">Web API Key<input className="input font-mono" placeholder="AIza..." value={fb.api_key} onChange={e => setFb({ ...fb, api_key: e.target.value })} /></label>
              <label className="fld">Auth Domain<input className="input" placeholder="xxxx.firebaseapp.com" value={fb.auth_domain} onChange={e => setFb({ ...fb, auth_domain: e.target.value })} /></label>
              <label className="fld">Project ID (tuỳ chọn)<input className="input" placeholder="smart-drl-xxxx" value={fb.project_id} onChange={e => setFb({ ...fb, project_id: e.target.value })} /></label>
              <button className="btn btn-primary settings-save" onClick={saveFb} disabled={fbBusy}><Save size={15} />{fbBusy ? "Đang lưu…" : "Lưu cấu hình Firebase"}</button>
            </div>
          </details>
        </section>
      </div>
      <section className="card feature-surface settings-about p-5 sm:p-6">
        <div className="settings-about-heading"><span className="workspace-icon profile-icon"><Info size={22} /></span><div><h2>ĐRL Buddy</h2><p>Bạn đồng hành điểm rèn luyện cho sinh viên HCMUS.</p></div></div>
        <div className="settings-about-tags"><span>FastAPI + React</span><span>HCMUS</span><span>Plus Jakarta Sans · Be Vietnam Pro</span></div>
        <p className="workspace-note mt-4">Phát triển bởi Huy. AI gợi ý, sinh viên quyết định. Điểm dự kiến không thay thế điểm chính thức.</p>
        {!fb.configured && <p className="workspace-note mt-2 break-all">Google Client ID dự phòng: {gid || "chưa cấu hình"}</p>}
      </section>
    </div>
  );
}

function SettingsToggle({ label, hint, on, onChange }) {
  return <div className="settings-toggle-row"><div><span>{label}</span><p>{hint}</p></div><button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="settings-switch"><i /></button></div>;
}
