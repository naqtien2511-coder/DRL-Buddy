import { useEffect, useId, useRef, useState } from "react";
import { api, loadSettings, saveSettings } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import AccountIdentity from "./AccountIdentity.jsx";
import { LogIn, UserPlus, LogOut, KeyRound, Link2, Unlink, Trash2, ChevronDown, LockKeyhole } from "lucide-react";

const GID_KEY = "drl_gid";
const LAST_G_KEY = "drl_last_google";
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** ← Nhúng Google Client ID (Web) của site vào đây để TẤT CẢ người dùng
 *  không phải cấu hình gì (Google vẫn bắt buộc có ID, xem giải thích). */
const DEFAULT_GID = "";

function errText(e) {
  return e?.message || "Lỗi không xác định";
}

/** Logo Google4 màu, SVG nội bộ (không CDN). */
function GLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" shrink="0">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Thẻ tài khoản: đăng ký/đăng nhập (cookie) + Google + hồ sơ + mật khẩu. */
export default function AuthCard({ tutorialStage = null, user, onAuthChange, standalone = false, initialMode = "login", onBusyChange }) {
  const toast = useToast();
  const [mode, setMode] = useState(initialMode);
  const errorId=useId();
  const [busy, setBusy] = useState(false);
  useEffect(()=>{onBusyChange?.(busy);},[busy,onBusyChange]);
  const [msg, setMsg] = useState(null);
  const [form, setForm] = useState({
    username: "", password: "", display_name: "", email: "",
    current_password: "", new_password: "",
  });
  const [gid, setGid] = useState("");
  const [showGis, setShowGis] = useState(false);
  const [googleReady, setGoogleReady] = useState(null);
  const [localOpen, setLocalOpen] = useState(false);
  useEffect(()=>{if(standalone){setMode(initialMode);setLocalOpen(false);setMsg(null);}},[initialMode,standalone]);
  const [gidBusy, setGidBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [delPass, setDelPass] = useState("");
  useEffect(() => {
    if (tutorialStage === null || tutorialStage === 0) return;
    // Walkthrough changes visible tabs only; never fills fields or submits auth.
    setMode(tutorialStage === 3 ? "register" : "login");
    setLocalOpen(tutorialStage === 2);
  }, [tutorialStage]);
  const gisRef = useRef(null);
  const gisInit = useRef("");
  const promptRef = useRef(null);
  const [showNative, setShowNative] = useState(false);
  const [lastG, setLastG] = useState({});

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const setMsgTone = (text, tone = "err") => setMsg({ text, tone });

  const finishAuth = async (fn) => {
    setBusy(true);
    try {
      await fn();
      onAuthChange?.();
      toast(mode === "register" ? "Đăng ký thành công" : "Đăng nhập thành công", "ok");
      setMsg(null);
    } catch (e) {
      setMsgTone(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    const u = form.username.trim();
    if (mode === "register") {
      if (!form.display_name.trim()) return setMsgTone("Nhập họ tên");
      if (!form.email.trim()) return setMsgTone("Nhập email");
      if (!EMAIL_OK.test(form.email.trim())) return setMsgTone("Email không hợp lệ");
    }
    if (!u || !form.password)
      return setMsgTone("Nhập tên đăng nhập và mật khẩu");
    if (mode === "register" && form.password.length < 6)
      return setMsgTone("Mật khẩu tối thiểu 6 ký tự");
    finishAuth(() =>
      mode === "login"
        ? api.post("/auth/login", { username: u, password: form.password })
        : api.post("/auth/register", {
            username: u,
            password: form.password,
            display_name: form.display_name.trim(),
            email: form.email.trim(),
          })
    );
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout", {});
      onAuthChange?.();
      toast("Đã đăng xuất", "ok");
    } catch (e) {
      toast(errText(e), "err");
    }
  };

  const saveProfile = () => {
    const email = hasGoogle ? user.email || "" : form.email;
    if (!email.trim() || !EMAIL_OK.test(email.trim()))
      return setMsgTone("Email không hợp lệ");
    finishAuth(() =>
      api.put("/auth/profile", {
        display_name: form.display_name,
        email: hasGoogle ? user.email : form.email,
        avatar_color: user?.avatar_color,
      })
    );
  };

  const changePassword = async () => {
    if (form.new_password.length < 6) return setMsgTone("Mật khẩu mới tối thiểu 6 ký tự");
    setBusy(true);
    try {
      if (user?.has_password === false) {
        await api.post("/auth/set-password", { password: form.new_password });
      } else {
        await api.post("/auth/password", { old_password: form.current_password, new_password: form.new_password });
      }
      setForm(f => ({ ...f, current_password: "", new_password: "" }));
      setMsgTone("Đã lưu mật khẩu", "ok"); onAuthChange?.(); toast("Đã lưu mật khẩu", "ok");
    } catch (e) { setMsgTone(errText(e)); }
    finally { setBusy(false); }
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      await api.post("/auth/delete", { password: delPass || null });
      onAuthChange?.();
      toast("Đã xoá tài khoản", "ok");
      setConfirmDel(false);
    } catch (e) {
      setMsgTone(errText(e));
    } finally {
      setBusy(false);
    }
  };

  /* ---- Google Sign-In (One Tap prompt → popup tư bản như Clawledge) ---- */
  const googleCallback = async (resp) => {
    try {
      const r = await api.post("/auth/google", { credential: resp.credential });
      try {
        localStorage.setItem(
          LAST_G_KEY,
          JSON.stringify({
            name: r.user?.display_name || "",
            email: r.user?.google_email || r.user?.email || "",
            picture: r.user?.google_picture || "",
          })
        );
        setLastG(JSON.parse(localStorage.getItem(LAST_G_KEY) || "{}"));
      } catch {
        /* noop */
      }
      onAuthChange?.();
      toast(user ? "Đã liên kết Google" : "Đăng nhập Google thành công", "ok");
      setMsg(null);
    } catch (e) {
      setMsgTone(errText(e));
    }
  };

  const initGis = (clientId) => {
    if (!clientId) return;
    const tryInit = () => {
      if (!window.google?.accounts?.id) return false;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: googleCallback,
      });
      /* Nút “Tiếp tục bằng…” → mở hộp chọn tài khoản Google (như Clawledge) */
      promptRef.current = () => {
        try {
          window.google.accounts.id.prompt((n) => {
            if (
              !n ||
              n.isNotDisplayed?.() ||
              n.isSkippedMoment?.() ||
              n.isDismissedMoment?.()
            ) {
              setShowNative(true); /* fallback: hiện nút Google chuẩn bên dưới */
            }
          });
        } catch {
          setShowNative(true);
        }
      };
      if (gisRef.current) {
        gisRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(gisRef.current, {
          theme: "outline",
          size: "medium",
          width: 300,
        });
      }
      gisInit.current = clientId;
      return true;
    };
    if (tryInit()) return;
    const t = setInterval(() => {
      if (tryInit()) clearInterval(t);
    }, 300);
    setTimeout(() => clearInterval(t), 8000);
  };

  useEffect(() => {
    try {
      const lg = JSON.parse(localStorage.getItem(LAST_G_KEY) || "{}");
      if (lg.name || lg.email || lg.picture) setLastG(lg);
    } catch {
      /* noop */
    }
    api
      .get("/auth/config")
      .then((c) => {
        const local = loadSettings().gid || localStorage.getItem(GID_KEY) || "";
        const cid = c.google_client_id || "";
        setGoogleReady(!!cid);
        setGid(cid || local || DEFAULT_GID);
        if (cid) {
          setShowGis(false);
          initGis(cid);
        } else {
          // A cached browser ID alone cannot configure server token verification.
          setShowGis(true);
        }
      })
      .catch(() => { setShowGis(true); setGoogleReady(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const saveGid = async () => {
    const v = gid.trim();
    if (!v || gidBusy) return;
    setGidBusy(true);
    try {
      await api.post('/auth/google-config', {client_id:v});
      localStorage.setItem(GID_KEY, v);
      saveSettings({ gid: v });
      initGis(v); setShowGis(false); setGoogleReady(true);
      toast('Đã lưu Google Client ID trên máy chủ', 'ok');
    } catch (e) { setMsg({tone:'err',text:e.message}); toast(e.message,'err'); }
    finally { setGidBusy(false); }
  };

  const hasGoogle = !!(user?.google_linked || user?.google_sub || user?.google_email);

  /** Google Identity Services, directly verified by the backend. */
  const googleClick = () => {
    if (promptRef.current) promptRef.current();
    else if (!window.google?.accounts?.id)
      toast("Google script chưa tải, kiểm tra kết nối mạng", "err");
    else setShowNative(true);
  };

  /* ================= ĐÃ ĐĂNG NHẬP ================= */
  if (user) {
    return (
      <div className="card p-5 account-access-card is-signed-in">
        <div className="account-access-identity">
          <AccountIdentity user={user} />
          <button className="btn btn-ghost account-access-logout" onClick={logout}>
            <LogOut size={15} /> Đăng xuất
          </button>
        </div>

        <div className="account-settings-sections">
          <section className="account-basics-card" aria-label="Thông tin hiển thị">
            <h3>THÔNG TIN HIỂN THỊ</h3>
            <p>Tên và email dùng cho tài khoản ĐRL Buddy, tách biệt với hồ sơ sinh viên.</p>
            <div className="account-basics-grid">
              <label className="fld">Tên hiển thị<input className="input" value={form.display_name || user.display_name || ""} onChange={set("display_name")} autoComplete="name" /></label>
              <label className="fld">Email<span className={`account-email-field ${hasGoogle ? "is-locked" : ""}`}><input className="input" type="email" aria-label="Email" value={hasGoogle ? user.email || "" : form.email || user.email || ""} onChange={set("email")} autoComplete="email" readOnly={hasGoogle} aria-describedby={hasGoogle ? "account-email-lock-note" : undefined} />{hasGoogle && <LockKeyhole size={15} aria-hidden="true" />}</span>{hasGoogle && <small id="account-email-lock-note" className="account-email-lock-note">Email đang liên kết với Google, không chỉnh sửa tại đây.</small>}</label>
            </div>
            <button className="btn btn-primary" onClick={saveProfile} disabled={busy}>{busy ? "Đang lưu…" : "Lưu thông tin tài khoản"}</button>
            {msg && <div id={errorId} role={msg.tone === "err" ? "alert" : "status"} className={msg.tone === "err" ? "msg-err" : "msg-ok"}>{msg.text}</div>}
          </section>

          <details className="account-security-section">
            <summary><span className="account-security-icon"><KeyRound size={18} /></span><span>Mật khẩu<small>Thay đổi mật khẩu đăng nhập</small></span><ChevronDown className="account-security-chevron" size={17} aria-hidden="true" /></summary>
            <div className="account-security-content">
            <div className="grid gap-2">
              {user.has_password === false ? <p className="workspace-note">Tên đăng nhập của bạn: <strong>{user.username}</strong>. Đặt mật khẩu riêng tại ĐRL Buddy để lần sau đăng nhập không cần dịch vụ bên ngoài. Mật khẩu từ dịch vụ cũ không được chuyển tự động.</p> : <input className="input" type="password" placeholder="Mật khẩu hiện tại" autoComplete="current-password"
                value={form.current_password} onChange={set("current_password")} />}
              <input className="input" type="password" placeholder="Mật khẩu mới (≥6 ký tự)"
                value={form.new_password} onChange={set("new_password")} />
              <button className="btn btn-ghost" onClick={changePassword} disabled={busy}>
                {user.has_password === false ? "Đặt mật khẩu đăng nhập" : "Đổi mật khẩu"}
              </button>
            </div>
            </div>
          </details>

          <details className="account-security-section">
            <summary><span className="account-security-icon"><Link2 size={18} /></span><span>Liên kết Google<small>{hasGoogle ? "Đã liên kết với Google" : "Quản lý phương thức đăng nhập"}</small></span><ChevronDown className="account-security-chevron" size={17} aria-hidden="true" /></summary>
            <div className="account-security-content">
            {hasGoogle ? (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm text-emerald-700">
                  Đã liên kết: {user.google_email || user.email}
                </span>
                <button className="btn btn-ghost"
                  onClick={() => api.post("/auth/unlink-google", {}).then(onAuthChange).catch((e) => setMsgTone(errText(e)))}>
                  <Unlink size={14} /> Bỏ liên kết
                </button>
              </div>
            ) : (
              <div className="grid gap-2">
                <p className="workspace-note">Xác minh bằng tài khoản Google của chính bạn để liên kết. Không thể liên kết chỉ bằng cách nhập email.</p>
                {showGis ? <p role="status" className="workspace-note">Chủ website cần cấu hình Google Client ID trong Cài đặt trước.</p> : <button className="btn btn-ghost w-full" onClick={googleClick}><Link2 size={14} /> Liên kết tài khoản Google</button>}
                <div ref={gisRef} className={showNative ? "gis-native" : "gis-hidden"} />
              </div>
            )}
            </div>
          </details>

          <details className="account-security-section account-danger-section">
            <summary><span className="account-security-icon"><Trash2 size={18} /></span><span>Xóa tài khoản<small>Thao tác không thể hoàn tác</small></span><ChevronDown className="account-security-chevron" size={17} aria-hidden="true" /></summary>
            <div className="account-security-content">
            {!confirmDel ? (
              <button className="flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:text-red-700"
                onClick={() => setConfirmDel(true)}>
                <Trash2 size={13} /> Xoá tài khoản…
              </button>
            ) : (
              <div className="grid gap-2">
                <div className="text-xs text-red-600">
                  Hành động không hoàn tác, dữ liệu người dùng sẽ bị xoá.
                </div>
                <input className="input" type="password" placeholder="Nhập mật khẩu để xác nhận"
                  value={delPass} onChange={(e) => setDelPass(e.target.value)} />
                <div className="flex gap-2">
                  <button className="btn flex-1 bg-red-600 text-white hover:bg-red-700"
                    onClick={deleteAccount} disabled={busy}>
                    Xoá vĩnh viễn
                  </button>
                  <button className="btn btn-ghost" onClick={() => { setConfirmDel(false); setDelPass(""); }}>
                    Huỷ
                  </button>
                </div>
              </div>
            )}
            </div>
          </details>
        </div>
      </div>
    );
  }

  /* ================= CHƯA ĐĂNG NHẬP ================= */
  const gName = lastG.name || "";
  const gEmail = lastG.email || "";
  const localForm = (
      <form data-tutorial="local-form" className="auth-local-form grid gap-2.5" onSubmit={e=>{e.preventDefault();if(!busy)submit();}} aria-describedby={msg ? errorId : undefined}>
        <label className="auth-field"><span>Tên đăng nhập</span><input className="input" aria-label="Tên đăng nhập" autoComplete="username" autoCapitalize="none" spellCheck={false} disabled={busy} placeholder="Tên đăng nhập (3–24 ký tự, a-z0-9_.)"
          value={form.username} onChange={set("username")} /></label>
        {mode === "register" && (
          <>
            <label className="auth-field"><span>Họ tên</span><input className="input" autoComplete="name" disabled={busy} placeholder="Họ tên" value={form.display_name}
              onChange={set("display_name")} /></label>
            <label className="auth-field"><span>Email</span><input className="input" type="email" autoComplete="email" disabled={busy} placeholder="Email" value={form.email}
              onChange={set("email")} /></label>
          </>
        )}
        <label className="auth-field"><span>Mật khẩu</span><input className="input" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} disabled={busy} placeholder="Mật khẩu"
          value={form.password} onChange={set("password")} /></label>
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Đăng ký"}
        </button>
      </form>
  );
  return (
    <div className={`card p-5 account-access-card is-guest ${standalone ? "auth-standalone" : ""}`} data-tutorial="auth-card" data-google-ready={googleReady === null ? 'loading' : String(googleReady)}>
      {/* tab Đăng nhập / Đăng ký (đầu thẻ như Clawledge) */}
      <div className="auth-mode-tabs flex rounded-lg border border-line bg-ice p-1">
        {[
          ["login", "Đăng nhập", LogIn],
          ["register", "Đăng ký", UserPlus],
        ].map(([m, t, Icon]) => (
          <button key={m} data-tutorial={m === "register" ? "register-tab" : "login-tab"}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-semibold transition ${
              mode === m ? "bg-white text-ink shadow-xs" : "text-slate-500 hover:text-ocean"}`}
            disabled={busy} aria-pressed={mode===m} onClick={() => { setMode(m); setLocalOpen(false); setMsg(null); }}>
            <Icon size={14} /> {t}
          </button>
        ))}
      </div>

      <h2 className="auth-form-title mt-4 text-xl font-extrabold tracking-tight">
        {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
      </h2>
      <p className="auth-form-description mt-1 text-xs leading-relaxed text-muted">
        {standalone ? "Một tài khoản, thêm một người bạn đồng hành cùng học kỳ." : googleReady ? "Tiếp tục với Google hoặc dùng tài khoản cục bộ." : "Dùng tên đăng nhập và mật khẩu đã tạo tại ĐRL Buddy."}{!standalone && " Hồ sơ sinh viên và phần nhập dữ liệu HCMUS ở phía trên."}
      </p>

      <div className="auth-provider-group">
      {standalone && googleReady===false ? <p className="auth-provider-unavailable">Google chưa được cấu hình trên máy chủ này. Bạn vẫn có thể dùng tài khoản ĐRL Buddy.</p> : showGis ? (
        <div className="mt-3 rounded-lg border border-line bg-ice px-3.5 py-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Chủ sở hữu site, Google Client ID
          </div>
          <div className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Google <b>bắt buộc</b> có Client ID (tạo miễn phí tại Google Cloud
            Console, thêm <code>{window.location.origin}</code> vào Authorized
            JavaScript origins). Bấm Lưu để cấu hình cả backend. Trên Render, nên đặt biến môi trường GOOGLE_CLIENT_ID để không mất cấu hình sau deploy.
          </div>
          <div className="mt-2 flex gap-2">
            <input className="input flex-1" placeholder="xxxx.apps.googleusercontent.com"
              value={gid} onChange={(e) => setGid(e.target.value)} />
            <button className="btn btn-primary" disabled={gidBusy} onClick={saveGid}>{gidBusy ? "Đang lưu…" : "Lưu"}</button>
          </div>
        </div>
      ) : googleReady === null ? <p className="workspace-note mt-4" role="status">Đang kiểm tra phương thức đăng nhập…</p> : (
        <>
          {/* Nút Google kiểu Clawledge: avatar + “Tiếp tục bằng…” + G logo */}
          <button
            type="button"
            className="google-btn mt-4"
            aria-label={standalone ? (gName ? `Tiếp tục với Google — ${gName}` : "Tiếp tục với Google") : undefined}
            disabled={busy}
            onClick={googleClick}
          >
            <span className="g-avatar">
              {lastG.picture ? (
                <img src={lastG.picture} alt="" />
              ) : gName ? (
                gName.trim().charAt(0).toUpperCase()
              ) : (
                <GLogo size={17} />
              )}
            </span>
            <span className="g-text">
              <span className="g-title">
                {standalone ? "Tiếp tục với Google" : gName ? (
                  <>
                    Tiếp tục bằng <b>{gName}</b>
                  </>
                ) : (
                  "Tiếp tục với Google"
                )}
              </span>
              {(standalone ? gName || gEmail : gEmail) && <span className="g-sub" title={standalone ? [gName,gEmail].filter(Boolean).join(" · ") : gEmail}>{standalone ? gName || gEmail : gEmail}</span>}
            </span>
            <span className="ml-auto shrink-0">
              <GLogo size={18} />
            </span>
          </button>
          <div ref={gisRef} className={showNative ? "gis-native" : "gis-hidden"} />
        </>
      )}

      </div>

      {mode === "login" && googleReady === true ? <details className="account-local-login" open={localOpen} onToggle={e => setLocalOpen(e.currentTarget.open)}>
        <summary><KeyRound size={15} aria-hidden="true" /><span>{standalone ? "Dùng tên đăng nhập & mật khẩu" : "Đăng nhập bằng tài khoản cục bộ"}</span><ChevronDown className="account-local-chevron" size={18} strokeWidth={2.2} aria-hidden="true" /></summary>
        <div className="account-local-content">{localForm}</div>
      </details> : localForm}
      <details className="account-migration-help mt-4"><summary>Quên tên đăng nhập hoặc cần hỗ trợ?</summary><p>Bạn có thể thử Google với email đã xác minh của mình. Nếu không nhớ tên đăng nhập hoặc chưa truy cập được tài khoản, hãy liên hệ người quản trị để được hỗ trợ xác minh và khôi phục. Đừng gửi mật khẩu hoặc mã xác thực cho bất kỳ ai.</p></details>
      {msg && <div id={errorId} role={msg.tone === "err" ? "alert" : "status"} className={msg.tone === "err" ? "msg-err" : "msg-ok"}>{msg.text}</div>}
    </div>
  );
}
