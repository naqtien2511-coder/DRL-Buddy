import WorkspaceStickerIcon from "../components/WorkspaceStickerIcon.jsx";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import { TableSkeleton } from "../components/Skeleton.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SummaryStats from "../components/SummaryStats.jsx";
import {activityListLocation} from "../components/activityLocation.mjs";
import {activityKind,activityWhen} from "../components/activityCard.mjs";
import {activityPoints,activityTeaser} from "../components/activityReading.mjs";
import ActivityCover from "../components/ActivityCover.jsx";
import {articleOrigin,publishedDate} from "../components/articleMedia.mjs";
import ActivityDetail from "../components/ActivityDetail.jsx";
import useStickyTools from "../components/useStickyTools.js";
import useActivityMorph from "../components/useActivityMorph.js";
import { Search, Save, Archive, ArrowLeft, ChevronLeft, ChevronRight, ArrowUpRight, GraduationCap, BriefcaseBusiness, HeartHandshake, Wrench, CalendarDays, Award, MapPin, Building2, BadgeCheck, Sparkles, CheckCircle2, RefreshCw, SlidersHorizontal, Inbox } from "lucide-react";

const LABELS = [
  ["", "Tất cả nhãn"],
  ["VERIFIED_DRL", "Đã xác minh ĐRL"],
  ["POTENTIAL_DRL", "Có tiềm năng ĐRL"],
  ["EVENT_CANDIDATE", "Ứng viên sự kiện"],
  ["INSUFFICIENT_INFO", "Chưa đủ thông tin"],
  ["NOT_RELEVANT", "Không phù hợp ĐRL"],
];
const LABEL_BADGES = {
  VERIFIED_DRL: "b-verified",
  POTENTIAL_DRL: "b-potential",
  EVENT_CANDIDATE: "b-candidate",
  INSUFFICIENT_INFO: "b-insuff",
  NOT_RELEVANT: "b-notrel",
};
const STATUS_TEXT = { ADMIN_APPROVED: "Đã được duyệt", RULE_CITED: "Đã đối chiếu quy chế", UNVERIFIED: "Chưa xác minh", NONE: "Chưa xác minh", VERIFIED: "Đã xác minh", REJECTED: "Đã từ chối", NEEDS_HUMAN_REVIEW: "Cần kiểm tra" };
const STATUSES = ["NONE", "NEEDS_HUMAN_REVIEW", "VERIFIED", "REJECTED"];
const LABEL_TEXT = Object.fromEntries(LABELS);
const LABEL_ICONS = { VERIFIED_DRL: BadgeCheck, POTENTIAL_DRL: Sparkles, EVENT_CANDIDATE: CalendarDays, INSUFFICIENT_INFO: Search, NOT_RELEVANT: Archive };

function WarehousePagination({ position, page, pageSize, totalPages, total, onPageChange }) {
  return (<nav aria-label={position === "top" ? "Phân trang hoạt động phía trên" : "Phân trang hoạt động"} data-position={position} className="card warehouse-surface warehouse-pagination flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="text-xs text-muted">{(page - 1) * pageSize + 1} đến {Math.min(page * pageSize, total)} / {total} hoạt động</span>
              <div className="flex items-center gap-2">
                <button className="btn btn-ghost" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPageChange(page - 1, position)}><ChevronLeft size={16} /></button>
                <span aria-current="page" className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-bold text-ocean" aria-live={position === "top" ? "polite" : "off"}>Trang {page} / {totalPages}</span>
                <button className="btn btn-ghost" aria-label="Trang sau" disabled={page >= totalPages} onClick={() => onPageChange(page + 1, position)}><ChevronRight size={16} /></button>
              </div>
            </nav>);
}

export default function Warehouse({ onPlanJourney, collectionPhase = "idle", initialLabel = "", initialDoneOnly = false, initialCriterion = "" }) {
  const toast = useToast();
  const [criterion, setCriterion] = useState(initialCriterion);
  const [label, setLabel] = useState(initialLabel);
  const [doneOnly, setDoneOnly] = useState(initialDoneOnly);
  const [pendingDone, setPendingDone] = useState(new Set());
  const doneLocks = useRef(new Set());
  const [participationWaves, setParticipationWaves] = useState({});
  const waveSequence = useRef(0);
  const [q, setQ] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = Number(Boolean(label)) + Number(Boolean(criterion)) + Number(doneOnly);
  const [items, setItems] = useState(null);
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ label: "POTENTIAL_DRL", status: "NONE", note: "", done: false });
  const [saving, setSaving] = useState(false);
  const savedForm = useRef(null);
  const exitDialog = useRef(null);
  const [page, setPage] = useState(1);
  const listScroll = useRef(0);
  const sceneRef = useRef(null);
  const morph = useActivityMorph();
  const returningToList = useRef(false);
  const selectedId = useRef(null);
  const selectedTile = () => document.querySelector('[data-activity-id="' + selectedId.current + '"]');
  const detailTitle = useRef(null);
  const resultsHeading = useRef(null);
  const stickyTools = useStickyTools();
  const scrollAfterPageChange = useRef(false);
  const pageSize = 10;
  const filteredItems = items ? items.filter(it => (!doneOnly || it.done || participationWaves[it.id]?.direction === "leave") && (!criterion || it.criterion_code === criterion)) : null;
  const totalPages = Math.max(1, Math.ceil((filteredItems?.length || 0) / pageSize));
  const visibleItems = (filteredItems || []).slice((page - 1) * pageSize, page * pageSize);
  const paginationProps = { page, pageSize, totalPages, total: filteredItems?.length || 0, onPageChange: (next, position) => {
    scrollAfterPageChange.current = position === "bottom";
    setPage(Math.max(1, Math.min(totalPages, next)));
  } };

  useEffect(() => {
    if (!scrollAfterPageChange.current) return;
    scrollAfterPageChange.current = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionOff = document.querySelector("[data-buddy-motion]")?.dataset.buddyMotion === "off";
    resultsHeading.current?.scrollIntoView({ behavior: reduced || motionOff ? "instant" : "smooth", block: "start" });
  }, [page]);
  useEffect(() => { setPage(1); }, [q, label, doneOnly, criterion]);
  useEffect(() => { setPage(p => Math.min(p, totalPages)); }, [totalPages]);
  useLayoutEffect(() => {
    if (sel) {
      detailTitle.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (returningToList.current) {
      returningToList.current = false;
      window.scrollTo({ top: listScroll.current, behavior: "instant" });
      document.querySelector('[data-activity-id="' + selectedId.current + '"]')?.focus({ preventScroll: true });
    }
  }, [sel?.id]);

  const backToList = () => morph.run(() => {
    returningToList.current = true;
    setSel(null);
  }, { from: sceneRef.current?.querySelector('.activity-brief-card'), to: () => selectedTile()?.closest('.activity-entry'), direction: 'back' });

  const requestBackToList = () => {
    if (saving || morph.busy()) return;
    const dirty = savedForm.current && Object.keys(form).some(key => form[key] !== savedForm.current[key]);
    if (dirty) exitDialog.current?.showModal();
    else backToList();
  };

  useEffect(() => {
    if (!sel) return;
    let press = null;
    const isBlank = target => target instanceof Element && target.closest('main.ocean-app') &&
      !document.querySelector('dialog[open], [aria-modal="true"]') &&
      !target.closest('.activity-brief-card, .activity-morph-overlay, button, a, input, select, textarea, label, summary, [role="button"], [contenteditable="true"]');
    const down = event => { press = event.button === 0 && isBlank(event.target) ? {x:event.clientX, y:event.clientY} : null; };
    const click = event => {
      const origin = press; press = null;
      if (!origin || event.button !== 0 || !isBlank(event.target) ||
          Math.hypot(event.clientX-origin.x, event.clientY-origin.y) > 6 || window.getSelection()?.toString()) return;
      event.preventDefault(); event.stopPropagation();
      requestBackToList();
    };
    const cancel = () => { press = null; };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointercancel', cancel, true);
    document.addEventListener('click', click, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointercancel', cancel, true);
      document.removeEventListener('click', click, true);
    };
  }, [sel, form, saving]);

  const [imageStatus, setImageStatus] = useState({});
  const findImage = async () => {
    if (!sel || imageStatus.busy) return;
    const id=sel.id;
    setImageStatus({id,busy:true,message:'Đang kiểm tra RSS và đối chiếu tiêu đề gốc…'});
    try {
      const result=await api.post(`/activities/${id}/image`, {});
      if(result.found){
        const patch={image_url:result.image_url,image_page_url:result.image_page_url,image_method:result.image_method,image_revision:Date.now()};
        setSel(current=>current?.id===id?{...current,...patch}:current);
        setItems(current=>current?.map(row=>row.id===id?{...row,...patch}:row));
      }
      setImageStatus({id,busy:false,message:result.message});
    } catch(e){setImageStatus({id,busy:false,message:e.message});}
  };

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (label) params.set("label", label);
    if (q) params.set("q", q);
    api
      .get("/activities?" + params.toString())
      .then((r) => setItems(r.items || []))
      .catch((e) => toast(e.message, "err"));
  }, [label, q, toast]);

  useEffect(() => {
    window.addEventListener('activities:changed', load);
    return () => window.removeEventListener('activities:changed', load);
  }, [load]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const pick = (it) => {
    if (morph.busy()) return;
    listScroll.current = window.scrollY;
    selectedId.current = it.id;
    morph.run(() => {
      setSel(it);
      const initial = { label: it.label || "POTENTIAL_DRL", status: it.status || "NONE", note: "", done: !!it.done };
      savedForm.current = initial;
      setForm(initial);
    }, { from: selectedTile()?.closest('.activity-entry'), to: () => sceneRef.current?.querySelector('.activity-brief-card') });
  };

  const toggleDone = async (it) => {
    if (doneLocks.current.has(it.id)) return;
    doneLocks.current.add(it.id);
    setPendingDone(new Set(doneLocks.current));
    const done = !it.done;
    try {
      const response = await api.post(`/activities/${it.id}`, { done });
      if (response?.ok === false) throw new Error("Chưa lưu được trạng thái tham gia");
      setItems(current => current?.map(row => row.id === it.id ? { ...row, done } : row));
      const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches && document.querySelector("[data-buddy-motion]")?.dataset.buddyMotion !== "off";
      setParticipationWaves(current => {
        const next = { ...current };
        if (animate) next[it.id] = { id: ++waveSequence.current, direction: done ? "enter" : "leave" };
        else delete next[it.id];
        return next;
      });
      window.dispatchEvent(new Event("activities:changed"));
      if (!done && doneOnly) toast("Đã bỏ đánh dấu tham gia", "info", {
        label: "Hoàn tác",
        onClick: () => toggleDone({ ...it, done: false }),
      });
    } catch (e) { toast(e.message, "err"); }
    finally { doneLocks.current.delete(it.id); setPendingDone(new Set(doneLocks.current)); }
  };

  const save = async () => {
    if (!sel) return;
    setSaving(true);
    const submitted = { ...form };
    try {
      await api.post(`/activities/${sel.id}`, {
        label: form.label,
        status: form.status,
        note: form.note,
        done: form.done,
      });
      savedForm.current = submitted;
      setSel(current => ({ ...current, label: submitted.label, status: submitted.status, done: submitted.done }));
      window.dispatchEvent(new Event("activities:changed"));
      toast("Đã cập nhật hoạt động", "ok");
      load();
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`warehouse-page warehouse-editorial space-y-5 ${sel ? "has-activity-detail" : ""}`}>
      {!sel && <PageHeader variant="warehouse"
        title="Kho hoạt động"
        subtitle="Một góc tin mới, nhiều cơ hội trải nghiệm. Tìm hoạt động phù hợp và đọc kỹ điều kiện trước khi tham gia."
        icon={Archive}
      />}

      {sel ? (
        <section ref={sceneRef} key="detail" className="warehouse-detail space-y-4" aria-label="Chi tiết hoạt động">
          <button className="btn btn-ghost" onClick={requestBackToList} disabled={saving} title="Bạn cũng có thể bấm vùng trống bên ngoài khung để quay lại">
            <ArrowLeft size={17} className="text-ocean" /> Quay lại danh sách
          </button>
          <ActivityDetail activity={sel} form={form} setForm={setForm} saving={saving} onSave={save} onPlanJourney={onPlanJourney?()=>onPlanJourney(sel):undefined} onFindImage={findImage} imageStatus={imageStatus.id===sel.id?imageStatus:{}} titleRef={detailTitle} labels={LABELS.slice(1)} statuses={STATUSES} statusText={STATUS_TEXT} />
          <dialog ref={exitDialog} className="activity-exit-dialog" aria-labelledby="activity-exit-title">
            <h3 id="activity-exit-title">Bỏ thay đổi chưa lưu?</h3>
            <p>Nhãn, trạng thái hoặc ghi chú của bạn đã thay đổi. Quay lại lúc này sẽ không lưu các thay đổi đó.</p>
            <div><button type="button" className="btn btn-ghost" onClick={() => exitDialog.current?.close()}>Tiếp tục chỉnh sửa</button><button type="button" className="btn btn-primary" onClick={() => { exitDialog.current?.close(); backToList(); }}>Bỏ thay đổi và quay lại</button></div>
          </dialog>
        </section>
      ) : (
        <section ref={sceneRef} key="list" className="warehouse-list space-y-5" aria-label="Danh sách hoạt động">
          <SummaryStats label="Thống kê kết quả đang lọc" items={[
            { title: "Kết quả", sticker:"warehouse", value: filteredItems?.length, Icon: Archive, tone: "sky" },
            { title: "Đã xác minh", sticker:"verified", value: filteredItems?.filter(it => it.is_verified ?? (["VERIFIED", "ADMIN_APPROVED", "RULE_CITED"].includes(it.status) || (it.status !== "REJECTED" && it.label === "VERIFIED_DRL"))).length, Icon: BadgeCheck, tone: "mint" },
            { title: "Đã tham gia", sticker:"joined", value: filteredItems?.filter(it => it.done).length, Icon: CheckCircle2, tone: "violet" },
          ]} />

          <div ref={stickyTools} className={`card warehouse-surface warehouse-filters ${filtersOpen ? "is-expanded" : ""}`}>
            <label className="fld warehouse-search min-w-0 flex-1">
              <span>Tìm hoạt động của bạn</span>
              <div className="relative">
                <Search size={17} className="absolute left-3.5 top-3.5 text-muted" aria-hidden="true" />
                <input className="input pl-10" placeholder="Tên hoạt động, chủ đề bạn quan tâm…" value={q} onChange={e => setQ(e.target.value)} />
              </div>
            </label>
            <button type="button" className="btn btn-ghost mobile-filter-toggle" aria-expanded={filtersOpen} aria-controls="warehouse-advanced-filters" onClick={() => setFiltersOpen(v => !v)}><SlidersHorizontal size={17} /><span>Lọc{activeFilterCount ? ` (${activeFilterCount})` : ""}</span></button>
            <button className="btn btn-ghost warehouse-refresh" onClick={load} aria-label="Tải lại hoạt động" title="Tải lại hoạt động"><RefreshCw size={17} /></button>
            <div id="warehouse-advanced-filters" className="warehouse-advanced-filters">
            <label className="fld warehouse-label-filter">
              <span className="flex items-center gap-1.5"><SlidersHorizontal size={12} aria-hidden="true" /> Phân loại ĐRL</span>
              <select aria-label="Phân loại ĐRL" className="input" value={label} onChange={e => setLabel(e.target.value)}>
                {LABELS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
            <label className="fld warehouse-criterion-filter"><span>Phần quy chế</span><select className="input" aria-label="Lọc theo phần" value={criterion} onChange={e => setCriterion(e.target.value)}><option value="">Tất cả phần</option>{[1,2,3,4,5].map(n => <option key={n} value={`TC_${n}`}>Phần {n}</option>)}{criterion && !/^TC_[1-5]$/.test(criterion) && <option value={criterion}>{criterion.replace(/^TC_(\d+)$/, "Phần $1")}</option>}</select></label>
            <button type="button" className="btn btn-ghost warehouse-done-filter" aria-pressed={doneOnly} onClick={() => setDoneOnly(v => !v)}><CheckCircle2 size={15} />Đã tham gia</button>
            {activeFilterCount > 0 && <button type="button" className="btn btn-ghost mobile-filter-clear" onClick={() => { setLabel(""); setCriterion(""); setDoneOnly(false); }}>Xóa bộ lọc ({activeFilterCount})</button>}
            </div>
          </div>

          <div ref={resultsHeading} className="warehouse-results-heading" style={{ scrollMarginTop: "var(--sticky-tools-clearance,120px)" }}>
            <div><h2>Khám phá hoạt động</h2><p>Chọn một hoạt động để xem chi tiết và cập nhật tiến độ.</p></div>
            <span>{filteredItems?.length ?? "..."} kết quả</span>
          </div>
          {filteredItems?.length > 0 && <WarehousePagination position="top" {...paginationProps} />}
          {!items ? (
            <TableSkeleton rows={6} cols={5} />
          ) : !filteredItems.length && !q && !label && !criterion && !doneOnly && collectionPhase !== "idle" ? null : !filteredItems.length ? (
            <div className="card warehouse-surface warehouse-empty">
              <span><WorkspaceStickerIcon kind="warehouse"/></span>
              <h3>Chưa tìm thấy hoạt động phù hợp</h3>
              <p>Thử từ khóa ngắn hơn hoặc đổi bộ lọc phân loại, tiêu chí nhé.</p>
              {(q || label || doneOnly || criterion) && <button className="btn btn-ghost mt-4" onClick={() => { setQ(""); setLabel(""); setDoneOnly(false); setCriterion(""); }}>Xóa bộ lọc</button>}
            </div>
          ) : (
            <div className="warehouse-activity-list news-activity-grid">
              {visibleItems.map(it => {
                const kind=activityKind(it.title);
                const Icon = ({academic:GraduationCap,career:BriefcaseBusiness,community:HeartHandshake,skills:Wrench})[kind.id] || CalendarDays;
                return (
                  <article key={it.id} className={`card warehouse-surface activity-entry ${it.done ? "is-participated" : participationWaves[it.id]?.direction === "leave" ? "is-leaving" : ""}`} data-done={!!it.done} data-kind={kind.id}>
                  <button type="button" className={`activity-mark-done activity-quick-toggle ${it.done?"is-checked":""}`} title={it.done?"Bỏ đánh dấu tham gia":"Đánh dấu đã tham gia"} aria-label={`${it.done ? "Bỏ đánh dấu tham gia" : "Đánh dấu đã tham gia"}: ${it.title}`} aria-pressed={!!it.done} disabled={pendingDone.has(it.id)} onClick={() => toggleDone(it)}>
                    <CheckCircle2 size={18} aria-hidden="true" /><span className="sr-only">{pendingDone.has(it.id)?"Đang lưu…":it.done?"Đã tham gia":"Đánh dấu tham gia"}</span>
                  </button>
                  {participationWaves[it.id] && <span key={participationWaves[it.id].id} className={`activity-participation-wave is-${participationWaves[it.id].direction}`} aria-hidden="true" onAnimationEnd={() => setParticipationWaves(current => { const next = { ...current }; if (next[it.id]?.id === participationWaves[it.id]?.id) delete next[it.id]; return next; })} />}
                  <button type="button" data-activity-id={it.id}
                    className={`activity-tile tone-${it.label || "EVENT_CANDIDATE"}`}
                    aria-label={`Xem chi tiết ${it.title}`} onClick={() => pick(it)}>
                    <ActivityCover url={it.image_url} Icon={Icon} label={kind.format}/>
                    <span className="activity-body">
                      <span className="activity-news-origin"><span>{articleOrigin(it)}</span>{publishedDate(it.published_at)&&<time>Đăng {publishedDate(it.published_at)}</time>}</span>
                      <span className="activity-type">{kind.label}<span>{kind.format}</span></span>
                      <span className="activity-title" data-morph-part="title" title={it.title}>{it.title}</span>
                      <span className="activity-preview">{activityTeaser(it)}</span>
                      <span className="activity-meta activity-date"><CalendarDays size={13} aria-hidden="true" /><span>{activityWhen(it.start_time)}</span></span>
                      <span className="activity-meta"><Building2 size={12} aria-hidden="true" /><span>{it.organizer || "Chưa rõ đơn vị tổ chức"}</span></span>
                      <span className="activity-meta activity-location"><MapPin size={12} aria-hidden="true" /><span title={it.location || undefined}>{activityListLocation(it.location,it.campus) || "Địa điểm sẽ được cập nhật"}</span></span>

                    </span>
                    <span className={`activity-aside ${it.scoring&&!it.scoring.known?"is-unresolved":""}`}>
                      <span className="activity-score"><Award size={16} aria-hidden="true" /><strong data-morph-part="score">{activityPoints(it)}</strong></span>
                      <span className="activity-score-caption">{it.scoring?.known ? (it.scoring.rule_code?`Mục ${it.scoring.rule_code} · ${it.scoring.level_pending?"chờ xác nhận cấp":"có điều kiện"}`:it.scoring.label) : it.scoring?"Cần đối chiếu PDF":"điểm dự kiến"}</span>
                      <span className="activity-open">Chi tiết <ArrowUpRight size={14} aria-hidden="true" /></span>
                    </span>
                  </button>
                  <div className="activity-entry-footer">
                      <span className="activity-tags">
                        <span className={`activity-label ${LABEL_BADGES[it.label] || "b-candidate"}`}>{LABEL_TEXT[it.label] || it.label || "Chưa phân loại"}</span>
                        {it.criterion_code && <span className="activity-criterion" data-criterion={it.criterion_code}>{it.scoring?.criterion_number?`Tiêu chí ${it.scoring.criterion_number}`:it.criterion_code.replace("TC_", "Phần ")}</span>}
                        {!it.done && <span className={`activity-status status-${it.status?.toLowerCase()}`}><span className="status-dot" />{STATUS_TEXT[it.status] || it.status || "Chưa xác minh"}</span>}
                      </span>
                  <div className="activity-entry-actions">
                  {it.done&&<span className="activity-joined-note"><CheckCircle2 size={13}/>Đã tham gia</span>}
                  {/^https?:\/\//i.test(it.registration_url || "") && <a className="activity-register-link" href={it.registration_url} target="_blank" rel="noopener noreferrer" aria-label={`Đăng ký tham gia: ${it.title}`}>Đăng ký tham gia <ArrowUpRight size={14} aria-hidden="true" /></a>}

                  </div>
                  </div>
                  </article>
                );
              })}
            </div>
          )}
          <p className="warehouse-disclaimer"><Award size={13} aria-hidden="true" /> Điểm hiển thị là dự kiến, tùy thuộc tiêu chí và kết quả xác minh.</p>
          {filteredItems?.length > 0 && <WarehousePagination position="bottom" {...paginationProps} />}
        </section>
      )}
    </div>
  );
}
