import CharacterAvatar from './components/CharacterAvatar.jsx';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Moon, Sun, UserRound, ArrowUpRight } from "lucide-react";
import { useTheme } from "./context/ThemeContext.jsx";
import Sidebar from "./components/Sidebar.jsx";
import useUiSounds from "./components/useUiSounds.js";
import useAutoCollection from "./components/useAutoCollection.js";
import CollectionNotice from "./components/CollectionNotice.jsx";
import BuddyChat from "./components/BuddyChat.jsx";
import BubbleEntrance, { BUBBLE_SESSION_KEY } from "./components/BubbleEntrance.jsx";
import { shortGreetingName } from "./components/dashboardGreeting.mjs";
import MobileNavigation from "./components/MobileNavigation.jsx";
import AccountDropdown from "./components/AccountDropdown.jsx";
import AccountTutorial from "./components/AccountTutorial.jsx";
import DashboardBackdrop from "./components/DashboardBackdrop.jsx";
import { BANNER_SESSION_KEY } from "./components/BannerOcean.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Crawler from "./pages/Crawler.jsx";
import Ingest from "./pages/Ingest.jsx";
import Warehouse from "./pages/Warehouse.jsx";
import Schedule from "./pages/Schedule.jsx";
import Pathway from "./pages/Pathway.jsx";
import Criteria from "./pages/Criteria.jsx";
import ML from "./pages/ML.jsx";
import Account from "./pages/Account.jsx";
import Login from "./pages/Login.jsx";
import Landing from "./pages/Landing.jsx";
import Settings from "./pages/Settings.jsx";
import { api } from "./services/api.js";
import { useToast } from "./context/ToastContext.jsx";

const TAB_ORDER = [
  "dashboard", "crawler", "ingest", "warehouse", "schedule",
  "pathway", "criteria", "ml", "settings", "account",
];

export default function App() {
  useUiSounds();
  const { resolvedTheme, setTheme } = useTheme();
  const [tab, setTab] = useState("dashboard");
  const [dir, setDir] = useState("fwd");
  const [dashKey, setDashKey] = useState(0);
  const [warehouseEntry, setWarehouseEntry] = useState({});
  const [accountEntry,setAccountEntry]=useState({});
  const [drag, setDrag] = useState(false);
  const [user, setUser] = useState(null);
  const [authResolved,setAuthResolved]=useState(false);
  const [guestExploring,setGuestExploring]=useState(false);
  const [loginMode,setLoginMode]=useState('login');
  const showLanding=authResolved&&!user&&!guestExploring&&tab!=='login';
  const workspaceActive=authResolved&&(!!user||guestExploring)&&tab!=='login';
  const collection=useAutoCollection(workspaceActive);
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => setAvatarFailed(false), [user?.google_picture]);
  const [pageAnim, setPageAnim] = useState(true);
  const [tutorialStep, setTutorialStep] = useState(null);
  const [entranceKey, setEntranceKey] = useState(0);
  const startTutorial = () => { window.scrollTo({top:0, behavior:"instant"}); setTutorialStep(0); };
  const loginReturn=useRef("dashboard"),loginTrigger=useRef(null),restoreLoginFocus=useRef(false);
  const openLogin=(mode="login")=>{setLoginMode(mode==="register"?"register":"login");loginReturn.current=showLanding?"landing":tab;loginTrigger.current={node:document.activeElement,selector:document.activeElement?.closest(".buddy-landing") ? (document.activeElement?.dataset.landingAction ? `[data-landing-action="${document.activeElement.dataset.landingAction}"]` : ".landing-login") : document.activeElement?.dataset.quickStartAction ? `[data-quick-start-action="${document.activeElement.dataset.quickStartAction}"]` : document.activeElement?.closest(".account-workspace-intro") ? ".account-workspace-intro button" : document.activeElement?.closest(".account-login-invite") ? ".account-login-invite button" : ".account-chip"};setTab("login");};
  const closeLogin=()=>{restoreLoginFocus.current=true;setTab(loginReturn.current==="landing"?"dashboard":loginReturn.current);};
  const dragDepth = useRef(0);
  const toast = useToast();

  /* Đồng bộ tùy chọn chuyển động. */
  useEffect(() => {
    const sync = () => {
      try {
        const s = JSON.parse(localStorage.getItem("drl_settings") || "{}");
        setPageAnim(s.pageAnim !== false);
      } catch {
        setPageAnim(true);
      }
    };
    sync();
    window.addEventListener("settings:changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("settings:changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const refreshAuth = useCallback(() => {
    return api
      .get("/auth/me")
      .then((r) => {setUser(r.user);if(!r.user)setGuestExploring(false);return r.user;})
      .catch(() => {setUser(null);setGuestExploring(false);})
      .finally(()=>setAuthResolved(true));
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Reset only on section changes. Detail/back navigation inside Warehouse
  // keeps its own focus and list-scroll restoration unchanged.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if(!restoreLoginFocus.current)return;
    restoreLoginFocus.current=false;
    const trigger=loginTrigger.current;let frame,observer,timer,stopped=false;
    const cleanup=()=>{stopped=true;cancelAnimationFrame(frame);clearTimeout(timer);observer?.disconnect();window.removeEventListener('pointerdown',cleanup,true);window.removeEventListener('keydown',cleanup,true);};
    const focus=()=>{if(stopped)return;const node=trigger?.node?.isConnected?trigger.node:document.querySelector(trigger?.selector||".account-chip");if(node&&!node.closest('[hidden],[inert]')&&node.getClientRects().length){node.focus({preventScroll:true});cleanup();}};
    // The returning dashboard may still be loading its checklist. Wait for its
    // real trigger rather than losing focus to body; never steal a new action.
    observer=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(focus);});
    observer.observe(document.getElementById('root'),{childList:true,subtree:true});
    window.addEventListener('pointerdown',cleanup,true);window.addEventListener('keydown',cleanup,true);
    frame=requestAnimationFrame(focus);timer=setTimeout(cleanup,2500);
    return cleanup;
  }, [tab,showLanding]);

  /* Điều hướng có chiều: tiến → trượt từ phải, lùi → trượt từ trái */
  const nav = useCallback(
    (t, options) => {
      if (t === "warehouse") setWarehouseEntry(options || {});
      if (t === "account") setAccountEntry({section:options?.section || "",token:performance.now()});
      setTab((cur) => {
        if (t === cur) return cur;
        setDir(TAB_ORDER.indexOf(t) > TAB_ORDER.indexOf(cur) ? "fwd" : "back");
        return t;
      });
    },
    []
  );

  /* Kéo-thả hcmus_sync.json vào BẤT KỲ đâu trên trang → tự động đồng bộ */
  useEffect(() => {
    if(!workspaceActive)return;
    const hasFile = (e) =>
      Array.from(e.dataTransfer?.types || []).includes("Files");
    const onDragEnter = (e) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      dragDepth.current += 1;
      setDrag(true);
    };
    const onDragOver = (e) => {
      if (hasFile(e)) e.preventDefault();
    };
    const onDragLeave = (e) => {
      e.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDrag(false);
    };
    const onDrop = async (e) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      dragDepth.current = 0;
      setDrag(false);
      const f = e.dataTransfer.files?.[0];
      if (!f) return;
      if (!f.name.toLowerCase().endsWith(".json")) {
        toast("Chỉ nhận file .json (hcmus_sync.json)", "err");
        return;
      }
      try {
        const payload = JSON.parse(await f.text());
        setTab("account");
        const r = await api.post("/sync", { payload });
        if (r.ok) {
          toast(
            `Đồng bộ OK, sinh viên ${r.result?.student_id || "?"}, ${r.result?.n_progress ?? 0} tiến độ, ${r.result?.n_timetable ?? 0} tiết TKB`,
            "ok"
          );
          setDashKey((k) => k + 1);
        } else {
          toast("Thiếu trường dữ liệu: " + (r.errors || []).join(", "), "err");
        }
      } catch (err) {
        toast("Không đọc được JSON: " + err.message, "err");
      }
    };
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [toast,workspaceActive]);

  const page = (() => {
    switch (tab) {
      case "dashboard":
        return <Dashboard onOpenPathway={() => { nav("pathway"); window.scrollTo({top:0,behavior:"instant"}); }} key={dashKey} isGuest={!user} greetingName={shortGreetingName(user)} onOpenAccount={section => { if(section==="account-login"&&!user)openLogin();else nav("account",{section:typeof section === "string" ? section : "account-login"}); }} onOpenCriteria={() => { nav("criteria"); window.scrollTo({ top: 0, behavior: "instant" }); }} onOpenWarehouse={criterion => { nav("warehouse", criterion ? { criterion } : {}); window.scrollTo({ top: 0, behavior: "instant" }); }} onSummaryNavigate={key => {
          if (key === "n_verified") nav("warehouse", { label: "VERIFIED_DRL" });
          else if (key === "n_completed") nav("warehouse", { doneOnly: true });
          else nav(({ n_activities: "warehouse", n_posts: "crawler", n_criteria: "criteria", n_schedule: "schedule" })[key] || "dashboard");
          window.scrollTo({ top: 0, behavior: "instant" });
        }} />;
      case "crawler":
        return <Crawler initialJobId={collection.job?.id} />;
      case "ingest":
        return <Ingest />;
      case "warehouse":
        return <Warehouse collectionPhase={collection.phase} key={`${warehouseEntry.label || "all"}-${!!warehouseEntry.doneOnly}-${warehouseEntry.criterion || "all"}`} initialCriterion={warehouseEntry.criterion || ""} initialLabel={warehouseEntry.label || ""} initialDoneOnly={!!warehouseEntry.doneOnly} />;
      case "schedule":
        return <Schedule onOpenSync={()=>nav("account",{section:"account-sync"})} />;
      case "pathway":
        return <Pathway onOpenSync={()=>nav("account",{section:"account-sync"})} />;
      case "criteria":
        return <Criteria />;
      case "ml":
        return <ML />;
      case "account":
        return <Account onCharacterSaved={next=>setUser(current=>current?.id===next.id?next:current)} entry={accountEntry} tutorialStage={tutorialStep} user={user} onAuthChange={refreshAuth} onOpenLogin={openLogin} refreshToken={dashKey} onDataChanged={() => setDashKey(k => k + 1)} onOpenSettings={() => { nav("settings"); window.scrollTo({ top: 0, behavior: "instant" }); }} />;
      case "settings":
        return <Settings onOpenAccount={() => { nav("account"); window.scrollTo({ top: 0, behavior: "instant" }); }} onMeetBuddy={() => { try { sessionStorage.removeItem(BANNER_SESSION_KEY); sessionStorage.removeItem(BUBBLE_SESSION_KEY); } catch {} setEntranceKey(key => key + 1); nav("dashboard"); window.scrollTo({ top: 0, behavior: "instant" }); }} />;
      default:
        return null;
    }
  })();

  const displayName = user ? user.display_name || user.student_id || user.username || user.email : "Đăng nhập";
  const initial = (displayName || "?").trim().charAt(0).toUpperCase();
  const subtitle = user
    ? "Tài khoản ĐRL Buddy"
    : "Hồ sơ & đồng bộ";

  if(!authResolved)return <main className="landing-boot" role="status"><span className="landing-boot-mark" aria-hidden="true">≈</span><p>Đang chuẩn bị ĐRL Buddy…</p></main>;
  if(showLanding)return <div data-buddy-motion={pageAnim ? 'on' : 'off'}><Landing motion={pageAnim} onLogin={()=>openLogin('login')} onStart={()=>openLogin('register')} onExplore={()=>{setGuestExploring(true);nav('dashboard');}}/></div>;
  if(tab === "login") return <div data-buddy-motion={pageAnim ? "on" : "off"}><Login initialMode={loginMode} motion={pageAnim} user={user} onClose={closeLogin} onOpenAccount={()=>{setGuestExploring(true);nav("account");}} onAuthChange={async()=>{const authenticated=await refreshAuth();if(!authenticated)return;if(loginReturn.current==='landing'||loginReturn.current==='dashboard'){try{sessionStorage.removeItem(BUBBLE_SESSION_KEY);}catch{/* A blocked session store must not prevent navigation. */}setEntranceKey(key=>key+1);nav('dashboard');}else nav('account');}} /></div>;

  return (
    <div className="relative min-h-screen" data-buddy-motion={pageAnim ? "on" : "off"}>
      <Sidebar tab={tab} onNav={nav} motion={pageAnim} onHelp={startTutorial} />
      <MobileNavigation tab={tab} onNav={nav} onHelp={startTutorial} />
      {tutorialStep !== null && <AccountTutorial step={tutorialStep} signedIn={!!user} onStep={next => { if (next > 0) nav("account"); setTutorialStep(next); }} onClose={() => setTutorialStep(null)} />}

      {/* Account dock: real profile navigation + separate keyboard-accessible menu. */}
      <div className="account-toolbar absolute right-4 top-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5" role="group" aria-label="Tài khoản và giao diện">
        <button
          type="button"
          className="theme-toggle grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          onClick={e => {
            const rect = e.currentTarget.getBoundingClientRect();
            setTheme(resolvedTheme === "dark" ? "light" : "dark", { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
          }}
          aria-label={resolvedTheme === "dark" ? "Bật giao diện sáng" : "Bật giao diện tối"}
          aria-pressed={resolvedTheme === "dark"}
          title={resolvedTheme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
        >{resolvedTheme === "dark" ? <Sun size={21} className="text-cyan-300" /> : <Moon size={21} className="text-cyan-700" />}</button>
      <div className={`account-chip-shell ${user ? "has-account-menu" : ""}`}>
      <button
        onClick={() => { if(!user)openLogin();else nav("account"); window.scrollTo({ top: 0, behavior: "instant" }); }}
        className="account-chip group flex items-center gap-2.5 text-left"
        title={user ? "Mở tài khoản, hồ sơ và đồng bộ" : "Đăng nhập ĐRL Buddy"}
        aria-label={user ? "Mở tài khoản, hồ sơ và đồng bộ" : "Đăng nhập ĐRL Buddy"}
        aria-current={tab === "account" ? "page" : undefined}
      >
        <span
          className="account-chip-avatar grid shrink-0 place-items-center overflow-hidden text-base font-bold text-white"
          style={{ background: user?.avatar_color || "#0284C7" }}
        >
          {user?.character ? <CharacterAvatar character={user.character}/> : user?.google_picture && !avatarFailed ? (
            <img src={user.google_picture} alt="" className="h-full w-full object-cover" onError={() => setAvatarFailed(true)} />
          ) : (
            user ? initial : <UserRound size={17} aria-hidden="true" />
          )}
        </span>
        <span className="account-chip-copy min-w-0 flex-1">
          <span className="account-chip-name block truncate text-ink" title={displayName}>
            {displayName}
          </span>
          <span className="account-chip-subtitle block truncate text-muted" title={subtitle}>
            {subtitle}
          </span>
        </span>
        {!user && <ArrowUpRight className="account-chip-chevron" size={16} aria-hidden="true" />}
      </button>
      {user && <AccountDropdown user={user} onAccount={() => nav("account")} onLogout={() => { setGuestExploring(false);setUser(null); setDashKey(k => k + 1); nav("account"); }} onError={message => toast(message, "err")} />}
      </div>
      </div>

      <main className={`ocean-app product-editorial ${tab === "account" ? "account-editorial" : ""} relative isolate lg:ml-[264px]`}>
        {["dashboard", "warehouse", "schedule", "crawler", "ingest", "pathway", "criteria", "ml", "settings", "account"].includes(tab) && <DashboardBackdrop />}
        {/* Chừa chỗ cho tài khoản; trang tổng quan có khoảng đầu gọn hơn. */}
        <div className={`${tab === "dashboard" ? "dashboard-content-width" : ""} mx-auto flex min-h-[80vh] max-w-[1040px] flex-col px-5 pb-32 sm:px-6 ${(tab === "dashboard" || tab === "crawler" || tab === "account") ? "pt-[84px] lg:pt-[92px]" : "pt-[104px] lg:pt-28"}`}>
          {["dashboard", "warehouse"].includes(tab) && <CollectionNotice compact={tab === "warehouse"} collection={collection} onOpenWarehouse={() => { collection.dismiss(); nav("warehouse"); }} onOpenCrawler={() => nav("crawler")} onOpenIngest={() => nav("ingest")} />}
          <div
            key={tab}
            data-page={tab}
            className={`${tab !== "dashboard" ? "workspace-page " : ""}${pageAnim ? "page-content page-fade-in" : "page-content"} ${tab === "dashboard" ? "dark:[&_.card]:!border dark:[&_.card]:!border-[#1E293B] dark:[&_.card]:!bg-[#0F172A] dark:[&_.card]:!shadow-none" : ""}`}
          >
            {page}
          </div>
        </div>
      </main>

      <BubbleEntrance key={entranceKey} enabled={pageAnim} home={tab === "dashboard"} />
      <BuddyChat />
      {/* Overlay kéo-thả JSON */}
      <div className={`drop-overlay ${drag ? "on" : ""}`}>
        <div className="drop-box">
          Thả file <b>hcmus_sync.json</b> vào đây
          <br />
          <span style={{ color: "#64748B", fontSize: 13 }}>
            Hệ thống sẽ đồng bộ và cập nhật dữ liệu ngay
          </span>
        </div>
      </div>
    </div>
  );
}
