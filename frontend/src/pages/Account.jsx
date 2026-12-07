import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ContactRound, FileJson, Settings2, ShieldCheck, UserRound, LockKeyhole, CircleHelp, CalendarDays } from "lucide-react";
import AuthCard from "../components/AuthCard.jsx";
import useAccountNavigation from "../components/useAccountNavigation.js";
import PageHeader from "../components/PageHeader.jsx";
import ProfileCard from "../components/ProfileCard.jsx";
import SyncCard from "../components/SyncCard.jsx";
import CharacterAvatar from "../components/CharacterAvatar.jsx";
import {DEFAULT_CHARACTER,normalizeCharacter,characterColor} from "../components/characterCatalog.js";
import {Pencil,ChevronDown} from "lucide-react";
import AccountMission from "../components/AccountMission.jsx";
import CharacterCreator from "../components/CharacterCreator.jsx";
import { api } from "../services/api.js";

export default function Account({ entry, tutorialStage = null, user, onAuthChange, onDataChanged, refreshToken, onOpenSettings, onOpenLogin, onCharacterSaved }) {
  const [data, setData] = useState(null);
  const characterStudio=useRef(null);
  const coverCharacter=normalizeCharacter(user?.character||DEFAULT_CHARACTER);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [syncVersion, setSyncVersion] = useState(0);
  const [highlightSync,setHighlightSync]=useState(false);
  const highlightTimer=useRef(null),highlightFrame=useRef(null),handledEntry=useRef(null);
  const highlight=()=>{setHighlightSync(false);cancelAnimationFrame(highlightFrame.current);highlightFrame.current=requestAnimationFrame(()=>setHighlightSync(true));clearTimeout(highlightTimer.current);highlightTimer.current=setTimeout(()=>setHighlightSync(false),1500);};
  const {active:activeSection,navigate}=useAccountNavigation();
  const navigateSection=(event,id)=>navigate(id,event);
  useEffect(()=>()=>{clearTimeout(highlightTimer.current);cancelAnimationFrame(highlightFrame.current);},[]);
  useEffect(()=>{
    if(!entry?.section||handledEntry.current===entry.token||(!data&&entry.section!=='account-login'))return;
    if(!['account-login','account-profile','account-sync','account-goal'].includes(entry.section))return;
    const frame=requestAnimationFrame(()=>{handledEntry.current=entry.token;navigateSection(null,entry.section);});
    return()=>cancelAnimationFrame(frame);
  },[entry,data,navigate]);
  useEffect(() => {
    let active = true;
    setError("");
    api.get("/dashboard").then(value => { if (active) setData(value); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [refreshToken, retry, user?.id]);

  useEffect(()=>{setData(null);},[user?.id]);
  const profileSaved = response => {
    if(response?.profile)setData(old=>({...old,...response}));
    onDataChanged();
  };

  const synced = () => {
    setSyncVersion(value => value + 1);
    setData(null);
    onDataChanged();
  };

  return <div className="account-page account-redesign account-refresh account-guided ocean-feature space-y-5" onClickCapture={e=>{if(e.target.closest('a[href="#account-sync"]'))highlight();}}>
    <PageHeader variant="account" introLabel="Giới thiệu" quiet title="Tài khoản của bạn" subtitle="" icon={UserRound} art={<div className="account-avatar-cover" style={{"--avatar-cover":characterColor("background",coverCharacter.background)}}><button type="button" className="account-mission-avatar" aria-label={user?.character?"Chỉnh sửa nhân vật của bạn":"Tạo nhân vật của bạn"} onClick={()=>characterStudio.current?.open()}><CharacterAvatar animated entrance="jump" character={user?.character||DEFAULT_CHARACTER}/><span><Pencil size={18}/></span></button></div>}>
    <AccountMission user={user} data={data} error={error} activeSection={activeSection} onOpenLogin={onOpenLogin} onGo={(id,event)=>{navigate(id,event);if(id==='account-sync'&&!event)highlight();}} />
    </PageHeader>

    <div className="account-data-heading"><div className="product-section-label"><span>01</span><h2>Hồ sơ & dữ liệu học kỳ</h2></div><a className="account-security-jump" href="#account-login" aria-current={activeSection==='account-login'?'location':undefined} onClick={e=>navigateSection(e,"account-login")}>Tài khoản & bảo mật<ChevronDown size={14}/></a></div>
    {error && <div className="account-load-error" role="alert"><p>Không tải được hồ sơ: {error}</p><button className="btn btn-ghost" onClick={() => setRetry(value => value + 1)}>Thử tải lại hồ sơ</button></div>}
    <section className="account-workspace grid items-stretch gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-label="Hồ sơ và đồng bộ HCMUS">
      <div tabIndex={-1} id="account-profile" className="min-w-0">{data ? <ProfileCard key={syncVersion} profile={data.profile || {}} accountUser={user} labels={data.score_type_labels} goalContext={data.goal_forecast || {}} deductionOptions={data.deduction_options || []} onSaved={profileSaved} /> : error ? <div className="card p-6 text-sm text-muted">Hồ sơ chưa tải được. Bạn có thể thử lại ở thông báo phía trên.</div> : <ProfileCard loading profile={{}} accountUser={user} />}</div>
      <div tabIndex={-1} id="account-sync" className={`min-w-0 ${highlightSync ? "is-guided-focus" : ""}`}><SyncCard accountUser={user} syncStatus={data?.sync_status} onSynced={synced} /></div>
    </section>
    <section className="account-workspace-intro account-overview-strip" aria-label="Tổng quan hồ sơ và dữ liệu">
      <div className="account-session-summary"><span className="account-session-symbol"><UserRound size={21}/></span><div><span className="account-overview-label">Tài khoản ĐRL Buddy</span><strong>{user ? user.display_name || user.username || 'Đã đăng nhập' : 'Bạn đang ở chế độ khách'}</strong><p>{user ? 'Quản lý thông tin đăng nhập ở mục bảo mật.' : 'Vẫn có thể cập nhật hồ sơ & nhập JSON.'}</p></div>{!user&&<button onClick={onOpenLogin}>Đăng nhập<ArrowRight size={14}/></button>}</div>
      <div className="account-data-summary"><CalendarDays size={18}/><div><span className="account-overview-label">Học kỳ trong hồ sơ</span><strong>{data ? data.profile?.semester || 'Chưa cập nhật' : error ? 'Chưa tải được' : 'Đang tải…'}</strong></div></div>
      <div className="account-data-summary"><FileJson size={18}/><div><span className="account-overview-label">Dữ liệu HCMUS</span><strong>{!data ? error ? 'Chưa tải được' : 'Đang tải…' : data.sync_status?.count == null ? 'Chưa có xác nhận đồng bộ' : Number(data.sync_status.count)>0 ? `${data.sync_status.count} lần nhập thành công` : 'Chưa nhập JSON thành công'}</strong></div></div>
    </section>
    <CharacterCreator ref={characterStudio} key={user?.id||'guest'} user={user} onSaved={onCharacterSaved} onOpenLogin={onOpenLogin}/>
    <section tabIndex={-1} id="account-login" className="account-login-grid" aria-labelledby="account-access-title">
      <div className="account-auth-panel">
        <div className="product-section-label"><span>02</span><h2 id="account-access-title">Tài khoản & bảo mật</h2></div>
        {user || tutorialStage !== null ? <AuthCard tutorialStage={tutorialStage} user={user} onAuthChange={onAuthChange} /> : <div className="account-login-invite card">
          <span className="account-invite-icon"><ShieldCheck size={25}/></span><h3>Thêm một người bạn đồng hành</h3><p>Đăng nhập để quản lý tài khoản ĐRL Buddy. Bạn vẫn có thể cập nhật hồ sơ và nhập JSON khi chưa đăng nhập.</p><button className="btn btn-primary" onClick={onOpenLogin}>Đến trang đăng nhập<ArrowRight size={16}/></button>
          <small>Không dùng mật khẩu HCMUS để đăng nhập tại đây.</small></div>}
      </div>
      <aside className="account-guide card" aria-label="Hướng dẫn tài khoản">
        <div className="account-guide-top"><span className="account-guide-icon" aria-hidden="true"><WorkspaceStickerIcon kind="account"/></span><span className="account-guide-kicker">DỮ LIỆU & QUYỀN RIÊNG TƯ</span></div>
        <h2>Dữ liệu rõ ràng, an tâm sử dụng</h2>
        <p>Tài khoản đăng nhập và hồ sơ sinh viên là hai phần riêng. ĐRL Buddy không cần mật khẩu cổng trường của bạn.</p>
        <div className="account-guide-links"><a href="#account-profile" onClick={e=>navigateSection(e,"account-profile")}><span><ContactRound size={17} />Hồ sơ & mục tiêu ĐRL</span><ArrowRight size={15} /></a><a href="#account-sync" onClick={e=>navigateSection(e,"account-sync")}><span><FileJson size={17} />Đồng bộ dữ liệu HCMUS</span><ArrowRight size={15} /></a></div>
        <div className="account-scope-notice"><LockKeyhole size={17} aria-hidden="true" /><p>Khi đăng nhập, hồ sơ, tiến độ và thời khóa biểu được lưu riêng theo tài khoản. Dữ liệu ở chế độ khách không tự chuyển vào tài khoản.</p></div>
        <details className="account-sync-explainer"><summary><CircleHelp size={14} />Đồng bộ hoạt động thế nào?</summary><p>Nhập file JSON hoặc dùng extension từ trình duyệt của bạn. ĐRL Buddy không tự đăng nhập cổng trường và không yêu cầu mật khẩu HCMUS.</p></details>
        <button className="account-settings-link" onClick={onOpenSettings}><Settings2 size={16} aria-hidden="true" />Cài đặt giao diện & kết nối<ArrowRight size={14} /></button>
      </aside>
    </section>

  </div>;
}
