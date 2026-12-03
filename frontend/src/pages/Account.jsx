import { useEffect, useState } from "react";
import { ArrowRight, ContactRound, FileJson, Settings2, ShieldCheck, UserRound } from "lucide-react";
import AuthCard from "../components/AuthCard.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ProfileCard from "../components/ProfileCard.jsx";
import SyncCard from "../components/SyncCard.jsx";
import Skeleton from "../components/Skeleton.jsx";
import { api } from "../services/api.js";

export default function Account({ user, onAuthChange, onDataChanged, refreshToken, onOpenSettings }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [syncVersion, setSyncVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    setData(null);
    api.get("/dashboard").then(value => { if (active) setData(value); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [refreshToken, retry]);

  const synced = () => {
    setSyncVersion(value => value + 1);
    setData(null);
    onDataChanged();
  };

  return <div className="account-page ocean-feature space-y-5">
    <PageHeader quiet title="Tài khoản của bạn" subtitle="Đăng nhập, cập nhật hồ sơ và đồng bộ dữ liệu HCMUS tại một nơi." icon={UserRound} />
    <nav className="account-shortcuts" aria-label="Mục trong tài khoản">
      <a href="#account-login"><UserRound size={15} aria-hidden="true" />{user ? "Thông tin đăng nhập" : "Đăng nhập / Đăng ký"}</a>
      <a href="#account-profile"><ContactRound size={15} aria-hidden="true" />Hồ sơ sinh viên</a>
      <a href="#account-sync"><FileJson size={15} aria-hidden="true" />Đồng bộ HCMUS</a>
    </nav>

    <section id="account-login" className="account-login-grid" aria-labelledby="account-access-title">
      <div className="account-auth-panel">
        <div className="product-section-label"><span>01</span><h2 id="account-access-title">TÀI KHOẢN ĐĂNG NHẬP</h2></div>
        <AuthCard user={user} onAuthChange={onAuthChange} />
      </div>
      <aside className="account-guide">
        <span className="account-guide-icon" aria-hidden="true"><ShieldCheck size={23} /></span>
        <h2>{user ? "Đang đăng nhập" : "Quản lý thông tin của bạn"}</h2>
        <p>{user ? `Bạn đang dùng tài khoản ${user.display_name || user.username || user.email || "ĐRL Buddy"}.` : "Đăng nhập hoặc tạo tài khoản. Hồ sơ sinh viên và dữ liệu HCMUS nằm ngay bên dưới."}</p>
        <div className="account-guide-links"><a href="#account-profile">Cập nhật hồ sơ <ArrowRight size={15} /></a><a href="#account-sync">Nhập dữ liệu HCMUS <ArrowRight size={15} /></a></div>
        <p className="account-data-note">Dữ liệu học tập hiện được lưu chung trên máy chủ ứng dụng, chưa tách riêng theo tài khoản. Đồng bộ HCMUS là nhập dữ liệu từ file JSON hoặc extension, không tự đăng nhập cổng trường.</p>
        <button className="account-settings-link" onClick={onOpenSettings}><Settings2 size={15} aria-hidden="true" />Cài đặt giao diện & kết nối</button>
      </aside>
    </section>

    <div className="product-section-label"><span>02</span><h2>HỒ SƠ & DỮ LIỆU HỌC KỲ</h2></div>
    {error && <div className="account-load-error" role="alert"><p>Không tải được hồ sơ: {error}</p><button className="btn btn-ghost" onClick={() => setRetry(value => value + 1)}>Thử tải lại hồ sơ</button></div>}
    <section className="account-workspace grid items-stretch gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-label="Hồ sơ và đồng bộ HCMUS">
      <div id="account-profile" className="min-w-0">{data ? <ProfileCard key={syncVersion} profile={data.profile || {}} labels={data.score_type_labels} onSaved={onDataChanged} /> : error ? <div className="card p-6 text-sm text-muted">Hồ sơ chưa tải được. Bạn có thể thử lại ở thông báo phía trên.</div> : <div className="card p-6" aria-label="Đang tải hồ sơ"><Skeleton className="h-5 w-44" /><Skeleton className="mt-5 h-80 w-full" /></div>}</div>
      <div id="account-sync" className="min-w-0"><SyncCard onSynced={synced} /></div>
    </section>
  </div>;
}
