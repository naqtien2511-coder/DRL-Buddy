import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { TableSkeleton } from "../components/Skeleton.jsx";
import ExtensionConnect from "../components/ExtensionConnect.jsx";
import MobileDisclosure from "../components/MobileDisclosure.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import EdgeLoading from "../components/EdgeLoading.jsx";
import { healthFeedback, maintenanceFeedback } from "../components/crawlerFeedback.mjs";
import { cleanCrawlMessage, sourceProgressText, sourceScope, sourceCatalog } from "../components/crawlProgress.mjs";
import { Play, Activity, Trash2, Merge, RefreshCw, Radar, Globe2, FileText, CheckCircle2, AlertCircle, Database, CirclePause, Server, Rss } from "lucide-react";

const ACTIONS = { run: "Đang thu thập bài đăng", health: "Đang kiểm tra kết nối nguồn", purge: "Đang dọn hoạt động đã kết thúc", merge: "Đang gộp bài trùng" };
const runStatus = s => ({ OK: "Thành công", ERROR: "Có lỗi", SKIPPED: "Đã bỏ qua", DISABLED: "Đã tắt" }[s] || s);
const sourceIsApi = s => String(s.source_type || "").toLowerCase().includes("api");
const sourceAutomatic = s => s.enabled != null ? !!Number(s.enabled) : s.connection_status === "AUTO_CRAWL";
const normalizeRun = r => ({ ...r, status: (r.status || []).map(s => ({
  ...s, name: s.name ?? s["Nguồn"],
  status: (s.status ?? s["Trạng thái"]) === "Lỗi" ? "ERROR" : (s.status ?? s["Trạng thái"]),
  collected: s["Số mục"], elapsed: s["Thời gian (s)"], note: s["Ghi chú"],
})) });
const normalizeHealth = r => (r.items || []).map(h => ({ ...h, name: h.name ?? h["Nguồn"], http_status: h.http_status ?? h["HTTP"], note: h.note ?? h["Chi tiết"], url: h["URL"], ms: h.ms }));
export default function Crawler({ initialJobId = "" }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [health, setHealth] = useState(null);
  const [lastRun, setLastRun] = useState(null);
  const [jobId, setJobId] = useState(() => sessionStorage.getItem('drl_crawl_job') || initialJobId);
  const [job, setJob] = useState(null);
  const [pollError, setPollError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const actionLock = useRef(false);
  const load = useCallback(async () => {
    setRefreshing(true); setLoadError("");
    try { const next = await api.get("/crawler/sources"); setData(next); return next; }
    catch (e) { setLoadError(e.message); toast(e.message, "err"); return null; }
    finally { setRefreshing(false); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);
  const act = async (name, fn, okMsg) => {
    if (actionLock.current) return null;
    actionLock.current = true; setBusy(name); setResult(null);
    try {
      const r = await fn();
      const feedback = name === 'health' ? healthFeedback(r) : { type: 'ok', text: typeof okMsg === 'function' ? okMsg(r) : okMsg };
      toast(feedback.text, feedback.type === 'ok' ? 'ok' : 'info');
      return r;
    } catch (e) { toast(e.message, "err"); return null; }
    finally { setBusy(""); actionLock.current = false; }
  };
  // Poll small status responses instead of holding a multi-minute HTTP request.
  useEffect(() => {
    if (!jobId) return;
    let active = true, timer;
    actionLock.current = true; setBusy('run');
    const poll = async () => {
      try {
        const next = await api.get(`/crawler/jobs/${jobId}`);
        if (!active) return;
        setJob(next); setPollError('');
        if (next.state !== 'running') {
          sessionStorage.removeItem('drl_crawl_job'); setJobId('');
          actionLock.current = false; setBusy('');
          if (next.state === 'done') {
            const r = normalizeRun(next.result);
            setLastRun(r);
            const failed = next.sources.some(s => s.state === 'error');
            setResult({type: failed ? 'warning' : 'ok', text: failed ? 'Đã xử lý xong; một số nguồn gặp lỗi. Các bài lấy được đã được lưu.' : 'Đã hoàn tất quét nhanh bài mới.'});
          } else setResult({type:'err', text:next.error});
          window.dispatchEvent(new Event('activities:changed'));
          load(); return;
        }
      } catch (e) {
        if (!active) return;
        if (e.status === 404) {
          sessionStorage.removeItem('drl_crawl_job'); setJobId('');
          actionLock.current = false; setBusy(''); setJob(null);
          setResult({type:'err',text:e.message}); return;
        }
        setPollError('Chưa nhận được tiến độ. Đang thử kết nối lại; không gửi thêm lượt quét.');
      }
      if (active) timer = setTimeout(poll, 1800);
    };
    poll();
    return () => { active = false; clearTimeout(timer); };
  }, [jobId, load]);
  useEffect(() => {
    if (!job || busy !== 'run') return;
    const tick = () => setElapsed(Math.max(0, Math.floor(Date.now()/1000 - job.started_at)));
    tick(); const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [job, busy]);
  const runCrawler = async () => {
    if (actionLock.current) return;
    actionLock.current = true; setBusy('run'); setResult(null); setJob(null); setPollError('');
    try {
      const next = await api.post('/crawler/jobs');
      setJob(next); setJobId(next.id); sessionStorage.setItem('drl_crawl_job', next.id);
    } catch (e) {
      setResult({type:'err', text:e.message}); setBusy(''); actionLock.current = false;
    }
  };
  const sources = data?.sources || [];
  const supported = data?.supported_sources || [];
  const scope = sourceScope(supported, sources);
  const catalog = sourceCatalog(supported, sources);
  const reload = async () => {
    setResult(null);
    const next = await load();
    const feedback = next ? { type: 'ok', text: `Đã cập nhật dữ liệu mới nhất lúc ${new Date().toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})} · ${next.sources?.length ?? 0} nguồn đã lưu.` } : { type: 'err', text: 'Không tải lại được dữ liệu. Vui lòng thử lại.' };
    if (next) toast(feedback.text, 'ok');
  };
  const duplicateText = typeof data?.duplicates === "object" && data.duplicates ? `${data.duplicates.dup_by_post_id ?? 0} trùng mã bài · ${data.duplicates.dup_by_title ?? 0} trùng tiêu đề` : `${data?.duplicates ?? 0} mục trùng`;
  return (
    <div className="crawler-page ocean-feature space-y-5">
      <PageHeader variant="crawler" title="Thu thập tự động" subtitle="Quét bài đăng mới từ các kênh thông tin của trường để lọc hoạt động ĐRL." icon={Radar} />
      <SummaryStats label="Tổng quan nguồn thu thập" items={[
        { Icon: Database, title: "Nguồn đã lưu", sticker:"layers", value: data ? sources.length : null, tone: "sky" },
        { Icon: Activity, title: "Nguồn hỗ trợ quét", sticker:"crawler", value: data?.supported_sources ? scope.total : null, tone: "mint" },
        { Icon: FileText, title: "Bài trong kho", sticker:"papers", value: data?.stats?.n_posts, tone: "violet" },
      ]} />
      {data?.supported_sources && <MobileDisclosure label="Phạm vi nguồn thu thập"><p className="crawler-scope-hint">Hệ thống quét từ <strong>{scope.total} nguồn mặc định của trường</strong> (bao gồm <strong>{scope.saved} nguồn đã lưu</strong> bên dưới). Bạn không cần thêm từng nguồn trước khi bắt đầu.</p></MobileDisclosure>}
      <section className={`card feature-surface crawler-control p-5 sm:p-6 ${busy ? "is-processing" : ""}`} aria-label="Điều khiển thu thập" aria-busy={!!busy}>
        {busy && <EdgeLoading />}
        <div className="crawler-control-top"><header className="workspace-heading"><span className="workspace-icon profile-icon"><WorkspaceStickerIcon kind="crawler"/></span><div><h2>Sẵn sàng tìm hoạt động mới?</h2><p>Quét bài đăng mới từ các kênh thông tin của trường để lọc hoạt động ĐRL.</p></div></header><button className="btn btn-primary crawler-run" onClick={runCrawler} disabled={!!busy || !data}><Play size={16} />{busy === "run" ? "Đang thu thập…" : "Bắt đầu thu thập"}</button></div>
        <MobileDisclosure label="Bảo trì dữ liệu"><div className="crawler-tools" role="group" aria-label="Công cụ bảo trì dữ liệu">
          <button className="btn btn-ghost" disabled={!!busy} onClick={() => act("health", () => api.post("/crawler/health"), null).then(r => r && setHealth(normalizeHealth(r)))}><Activity size={15} />Kiểm tra nguồn</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={() => act("purge", () => api.post("/activities/purge"), r => maintenanceFeedback("purge", r)).then(r => r && load())}><Trash2 size={15} />Dọn bài hết hạn</button>
          <button className="btn btn-ghost" disabled={!!busy} onClick={() => act("merge", () => api.post("/activities/merge"), r => maintenanceFeedback("merge", r)).then(r => r && load())}><Merge size={15} />Gộp bài trùng</button>
          <button className="btn btn-ghost" onClick={reload} disabled={!!busy || refreshing}><RefreshCw size={15} />Tải lại</button>
        </div>
        </MobileDisclosure>
        {busy === 'run' && <div className="crawler-live-progress" aria-label="Tiến độ thu thập">
          <p className="crawler-live-summary" role="status">{job ? `${job.completed}/${job.total} nguồn đã xử lý · ${elapsed}s · ${job.n_records} bài qua bộ lọc` : 'Đang tạo lượt quét nhanh…'}</p>
          <p className="crawler-quick-hint">Quét nhanh trang mới nhất, tối đa 10 bài mỗi nguồn; chạy tối đa 2 nguồn cùng lúc. Bài đã lưu được bỏ qua. Không phải lượt quét toàn bộ lịch sử.</p>
          {job && <div className="crawler-source-meter" role="progressbar" aria-label="Số nguồn đã xử lý" aria-valuemin={0} aria-valuemax={Math.max(1,Number(job.total)||0)} aria-valuenow={Math.max(0,Math.min(Number(job.completed)||0,Number(job.total)||0))} aria-valuetext={`${job.completed||0}/${job.total||0} nguồn đã xử lý`}><span style={{transform:`scaleX(${job.total>0?Math.max(0,Math.min(1,(Number(job.completed)||0)/job.total)):0})`}}/></div>}
          <ul>{job?.sources.map(s => <li key={s.key} className={`crawl-stage stage-${s.state}`}><span className="crawl-stage-dot" aria-hidden="true" /><div><strong>{s.name}</strong><p className="crawl-stage-summary">{sourceProgressText(s)}</p>{s.state === 'error' && s.message && <details className="crawl-log-details"><summary>Chi tiết lỗi</summary><p>{cleanCrawlMessage(s.message)}</p></details>}</div></li>)}</ul>
          {pollError && <p role="status" className="crawler-quick-hint">{pollError}</p>}
        </div>}
        {busy && <div className="sr-only" role="progressbar" aria-label={ACTIONS[busy]} aria-valuetext="Đang chờ phản hồi từ máy chủ" />}
        <div role="status" aria-live="polite" aria-atomic="true" className={busy || !result ? "sr-only" : `crawler-action-status result-${result.type}`}>
          {busy ? ACTIONS[busy] : result && <>{result.type === "ok" ? <CheckCircle2 size={15} aria-hidden="true" /> : <AlertCircle size={15} aria-hidden="true" />}<span>{result.text}</span></>}
        </div>
      </section>
      <section className="card feature-surface overflow-hidden" aria-label="Nguồn thu thập">
        <div className="feature-section-heading"><div><h2>Nguồn thu thập</h2><p>{data ? `${supported.length} nguồn tự động · ${scope.saved} nguồn đã ghi nhận trong kho. ${duplicateText}` : "Đang tải danh sách nguồn…"}</p></div><span className="workspace-chip">{data ? catalog.length : "..."} nguồn</span></div>
        {refreshing && <div className="crawler-progress-track source-loading" role="progressbar" aria-label="Đang tải nguồn"><span className="is-indeterminate" /></div>}
        {loadError && <div role="alert" className="m-4 rounded-xl bg-red-50 p-4 text-xs text-red-700">Không tải được nguồn: {loadError}<button className="ml-3 underline" onClick={load}>Thử lại</button></div>}
        {!data && !loadError ? <TableSkeleton rows={3} cols={3} /> : !catalog.length ? <div className="feature-empty"><WorkspaceStickerIcon kind="crawler"/><h3>Chưa có nguồn đã lưu</h3><p>Nguồn được ghi nhận sau khi đồng bộ hoặc thu thập dữ liệu.</p></div> : <div className="crawler-sources">{catalog.map((s, i) => <article key={s.key || `saved-${s.id ?? i}`} className="crawler-source"><span className={`source-art ${String(s.source_type).toLowerCase().includes("pdf") ? "is-pdf" : ""}`}>{String(s.source_type).includes("rss") ? <Rss size={22} aria-hidden="true" /> : sourceIsApi(s) ? <Server size={22} aria-hidden="true" /> : String(s.source_type).toLowerCase().includes("html") ? <Globe2 size={22} aria-hidden="true" /> : <FileText size={22} aria-hidden="true" />}</span><div className="min-w-0 flex-1"><h3>{s.name}</h3><p>{s.url || s.base_url || s.path || "Chưa có đường dẫn"}</p><div className="source-tags"><span className="workspace-chip">{String(s.source_type).includes("rss") ? "RSS" : s.source_type || "Chưa rõ loại"}</span><span className={`source-enabled ${sourceAutomatic(s) ? "is-on" : s.connection_status?.startsWith("MANUAL_ONLY") ? "is-manual" : "is-off"}`}>{sourceAutomatic(s) ? <CheckCircle2 size={12} /> : <CirclePause size={12} />}{sourceAutomatic(s) ? "Tự động" : s.connection_status?.startsWith("MANUAL_ONLY") ? "Nhập thủ công" : "Đã tắt"}</span></div></div><span className="source-posts">{s.posts != null ? <><strong>{s.posts}</strong><span>bài đăng</span></> : <><span>{s.registered ? "Đã ghi nhận trong kho" : "Nguồn mặc định"}</span><span>{s.last_synced_at ? `Ghi nhận ${new Date(s.last_synced_at).toLocaleDateString("vi-VN")}` : "Chưa có dữ liệu đã lưu"}</span></>}</span></article>)}</div>}
      </section>
      <ExtensionConnect />
      {lastRun && <section className="card feature-surface overflow-hidden" aria-label="Lần chạy gần nhất"><div className="feature-section-heading"><div><h2>Kết quả lần chạy gần nhất</h2><p>{lastRun.n_records ?? 0} bản ghi thu thập được từ phản hồi máy chủ.</p></div></div><div className="crawler-result-list">{(lastRun.status || []).map((s, i) => <article className="crawler-result" key={i}><span className={`result-state ${s.status === "ERROR" ? "has-error" : ""}`}>{s.status === "ERROR" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}</span><div className="min-w-0 flex-1"><h3>{s.name}</h3><p>{runStatus(s.status)}{s.collected != null ? ` · ${s.collected} mục thu thập` : s.new_posts != null ? ` · ${s.new_posts} bài mới` : ""}{s.updated != null ? ` · ${s.updated} cập nhật` : ""}{s.elapsed != null ? ` · ${s.elapsed}s` : ""}</p>{(s.error || s.note) && <details className="crawl-log-details"><summary>{s.status === "ERROR" ? "Chi tiết lỗi" : "Chi tiết xử lý"}</summary><p>{cleanCrawlMessage(s.error || s.note)}</p></details>}</div></article>)}{!lastRun.status?.length && <div className="feature-empty"><p>Máy chủ không trả chi tiết theo nguồn.</p></div>}</div></section>}
      {health && <section className="card feature-surface overflow-hidden" aria-label="Sức khỏe nguồn"><div className="feature-section-heading"><div><h2>Sức khỏe kết nối</h2><p>Kết quả kiểm tra từng nguồn dữ liệu.</p></div></div>{health.map((h, i) => <article className="crawler-result" key={i}><span className={`result-state ${h.error || Number(h.http_status) !== 200 || h.json_readable === false || h.rss_readable === false || /JSON không đọc được/i.test(h.note || "") ? "has-error" : ""}`}><Activity size={18} /></span><div className="min-w-0 flex-1"><h3>{h.name}</h3><p>HTTP {h.http_status ?? "Chưa rõ"}{h.rss_readable === true ? " · Đọc được RSS" : h.rss_readable === false ? " · Không đọc được RSS" : h.json_readable === true ? " · Đọc được JSON" : h.json_readable === false ? " · Không đọc được JSON" : " · Chưa xác minh dữ liệu"}{h.posts_today != null ? ` · ${h.posts_today} bài trong ngày` : ""}{h.ms != null ? ` · ${h.ms}ms` : ""}</p>{(h.note || h.error) && <p className="break-words">{h.note || h.error}</p>}</div></article>)}{!health.length && <div className="feature-empty"><p>Chưa có kết quả kiểm tra nguồn.</p></div>}</section>}
    </div>
  );
}
