import RegulationReference from "../components/RegulationReference.jsx";
import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import useStickyTools from "../components/useStickyTools.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { TableSkeleton } from "../components/Skeleton.jsx";
import MobileDisclosure from "../components/MobileDisclosure.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import { BookOpen, RefreshCw, Search, Layers, ShieldCheck, ChevronDown, FileCheck2, Info, ArrowUpRight } from "lucide-react";

const TONES = ["#0284c7", "#7c3aed", "#059669", "#d97706", "#db2777"];
const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
const categoryOf = c => c.category || c.group || "Chưa phân nhóm";

function CriterionDisclosure({ children, ...props }) {
  const ref = useRef(null);
  const animation = useRef(null);
  useEffect(() => () => animation.current?.cancel(), []);
  const toggle = event => {
    if (!event.target.closest("summary")) return;
    event.preventDefault();
    const el = ref.current;
    const opening = !(el.dataset.expanded === "true" || (!el.dataset.expanded && el.open));
    const from = el.getBoundingClientRect().height;
    animation.current?.cancel();
    el.dataset.expanded = String(opening);
    const summary = el.querySelector("summary");
    summary.setAttribute("aria-expanded", String(opening));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector("[data-buddy-motion]")?.dataset.buddyMotion === "off") { el.open = opening; return; }
    el.open = true;
    const to = opening ? el.getBoundingClientRect().height : summary.getBoundingClientRect().height + 2;
    const active = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 260, easing: "cubic-bezier(.22,.8,.25,1)" });
    animation.current = active;
    active.onfinish = () => { el.open = opening; animation.current = null; };
  };
  return <details {...props} ref={ref} onClick={toggle}>{children}</details>;
}

export default function Criteria() {
  const stickyTools = useStickyTools();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [regulation, setRegulation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    api.get("/criteria").then(r => { setItems(r.items || []); setRegulation(r.regulation || null); }).catch(e => { setError(e.message); toast(e.message, "err"); });
  }, [toast]);
  useEffect(load, [load]);
  const groups = useMemo(() => [...new Set([...(regulation?.groups || []).map(categoryOf), ...(items || []).map(categoryOf)])], [items, regulation]);
  const filtered = (items || []).filter(c => (!group || categoryOf(c) === group) && normalize([c.code,c.name,categoryOf(c),c.evidence_required].join(" ")).includes(normalize(query)));
  const loadFramework = async () => {
    setBusy(true);
    try {
      const r = await api.post("/criteria/framework");
      toast(`Đã nạp khung quy chế, ${r.loaded} tiêu chí`, "ok"); load();
    } catch (e) { toast(e.message, "err"); }
    finally { setBusy(false); }
  };
  return (
    <div className="studio-page criteria-studio space-y-5">
      <PageHeader variant="criteria" title="Quy chế ĐRL" subtitle="Hiểu tiêu chí, chuẩn bị minh chứng và theo dõi đúng mục tiêu rèn luyện của bạn." icon={BookOpen} />
      <SummaryStats label="Tổng quan quy chế" items={[
        { title: "Tiêu chí", sticker:"criteria", value: items?.length, Icon: BookOpen, tone: "violet" },
        { title: "Nhóm nội dung", sticker:"layers", value: items ? groups.length : null, Icon: Layers, tone: "sky" },
        { title: "Bắt buộc", sticker:"verified", value: items ? items.filter(c => Boolean(Number(c.mandatory))).length : null, Icon: ShieldCheck, tone: "mint" },
      ]} />
      <section ref={stickyTools} className="card studio-panel criteria-search-panel space-y-4" aria-label="Tìm kiếm tiêu chí">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-[180px] flex-1"><span className="sr-only">Tìm tiêu chí</span><Search size={17} className="absolute left-3 top-3 text-violet-500" /><input className="input pl-10" placeholder="Tìm mã, tên tiêu chí hoặc minh chứng…" value={query} onChange={e=>setQuery(e.target.value)} /></label>
          <MobileDisclosure label="Công cụ">
          <button className="btn btn-ghost" onClick={load} aria-label="Tải lại tiêu chí"><RefreshCw size={16} className="text-ocean" /> Tải lại</button>
          <button className="btn btn-primary criteria-load-framework" onClick={loadFramework} disabled={busy}><BookOpen size={15} />{busy ? "Đang nạp…" : "Nạp khung quy chế"}</button>
          </MobileDisclosure>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Lọc theo nhóm">
          {["",...groups].map((g,i)=><button key={g} aria-pressed={group===g} onClick={()=>setGroup(g)} className={`criteria-filter ${group===g ? "active" : ""}`} style={{"--filter-color":g ? TONES[(i-1)%TONES.length] : "#0284c7"}}>{g || "Tất cả"}</button>)}
        </div>
      </section>

      {regulation && <RegulationReference regulation={regulation} query={query} group={group} />}
      {error ? <div className="card p-5 text-sm text-red-600">Không tải được tiêu chí. {error}<button className="btn btn-ghost ml-3" onClick={load}>Thử lại</button></div> : !items ? <TableSkeleton rows={5} cols={3} /> : <section aria-label="Danh mục tiêu chí" className="space-y-3">
        <div className="flex items-center justify-between"><div className="criteria-catalog-title"><h2 className="studio-list-title">Danh mục đang lưu</h2><details className="forecast-info criteria-source-info" onKeyDown={event => { if (event.key === "Escape") { event.currentTarget.open = false; event.stopPropagation(); } }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}><summary aria-label="Lưu ý về dữ liệu quy chế"><Info size={16} aria-hidden="true" /></summary><div className="forecast-info-panel" role="note">Dữ liệu bên dưới là danh mục đang lưu trong hệ thống. Hãy đối chiếu quy chế chính thức áp dụng cho học kỳ của bạn. Điểm tối đa từng tiêu chí không nhất thiết cộng trực tiếp thành điểm tổng.</div></details></div><span className="text-xs text-muted" aria-live="polite">{filtered.length} / {items.length} tiêu chí</span></div>
        {filtered.map((c,i)=>{
          const tone=TONES[Math.max(0,groups.indexOf(categoryOf(c)))%TONES.length];
          return <CriterionDisclosure key={c.code || i} className="criteria-item card overflow-hidden" style={{"--criterion-color":tone}}>
            <summary aria-expanded="false" className="flex cursor-pointer list-none items-start gap-3 p-4 sm:p-5">
              <span data-criterion={c.code} className="criterion-code shrink-0 rounded-lg px-2.5 py-2 text-xs font-extrabold">{c.code || "N/A"}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm sm:text-base font-bold leading-relaxed text-ink">{c.name}</span><span className="criterion-category mt-1.5 block text-xs leading-relaxed text-muted">{categoryOf(c)}</span><span className="mt-2 flex flex-wrap gap-1.5">{Boolean(Number(c.mandatory)) && <span className="badge b-verified">Bắt buộc</span>}{Boolean(Number(c.is_demo)) && <span className="badge b-insuff">Dữ liệu mẫu</span>}</span></span>
              <span className="criteria-score-disclosure"><span className="text-right"><b className="block text-xl font-extrabold tabular-nums" style={{color:tone}}>{c.max_score ?? "-"}</b><small className="text-[10px] text-muted">điểm tối đa</small></span><ChevronDown size={18} className="criteria-chevron" aria-hidden="true" /></span>
            </summary>
            <div className="criteria-details grid gap-4 border-t border-line bg-slate-50/70 p-5 sm:grid-cols-2 text-sm">
              <div><h3 className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500"><FileCheck2 size={16} className="text-emerald-600" /> Minh chứng</h3><p className="mt-2 leading-relaxed text-slate-700">{c.evidence_required || "Chưa có yêu cầu minh chứng trong dữ liệu."}</p></div>
              <div><h3 className="text-xs font-extrabold uppercase text-slate-500">Điểm quy đổi</h3><p className="mt-2 text-slate-700">{c.conversion ?? "Chưa cung cấp trong danh mục."}</p></div>
              <div className="sm:col-span-2"><h3 className="text-xs font-extrabold uppercase text-slate-500">Tham chiếu quy chế</h3><p className="mt-2 leading-relaxed text-slate-700">{c.rule_reference || "Chưa có tham chiếu. Cần đối chiếu văn bản chính thức."}</p></div>
            </div>
          </CriterionDisclosure>;
        })}
        {!filtered.length && <div className="card p-8 text-center"><span className="workspace-empty-art"><WorkspaceStickerIcon kind="criteria"/></span><p className="text-sm font-bold">{items.length ? "Không có tiêu chí phù hợp" : "Chưa có tiêu chí"}</p><p className="mt-2 text-xs text-muted">{items.length ? "Thử từ khóa hoặc nhóm nội dung khác." : "Bấm Nạp khung quy chế để bắt đầu tra cứu."}</p>{items.length > 0 && <button className="btn btn-ghost mt-4" onClick={()=>{setQuery("");setGroup("");}}>Xóa bộ lọc</button>}</div>}
      </section>}
    </div>
  );
}
