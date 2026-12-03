/* Smart DRL Assistant — front-end (vanilla JS, nối FastAPI) */
"use strict";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

/* ---------------- helpers ---------------- */
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (_) { /* ignore */ }
  if (!res.ok) {
    const msg = (data && (data.detail || data.errors)) || res.statusText;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

function toast(text, isErr = false) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.toggle("err", isErr);
  el.hidden = false;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.hidden = true; }, 3200);
}

function setMsg(sel, text, kind = "info") {
  const el = $(sel);
  if (!el) return;
  el.textContent = text || "";
  el.className = "msg " + kind;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn._t = btn.textContent; btn.textContent = label || "Đang xử lý…"; btn.disabled = true; }
  else { btn.textContent = btn._t || label; btn.disabled = false; }
}

const LABEL_CLS = {
  VERIFIED_DRL: "b-verified",
  POTENTIAL_DRL: "b-potential",
  INSUFFICIENT_INFO: "b-insuff",
  NOT_RELEVANT: "b-notrel",
};
function labelBadge(l) {
  const k = String(l || "").trim();
  return `<span class="badge ${LABEL_CLS[k] || "b-candidate"}">${esc(k || "CHƯA NHÃN")}</span>`;
}

/* ---------------- router ---------------- */
const loaders = {};
let current = "dashboard";
const PAGE_ORDER = ["dashboard", "crawler", "ingest", "warehouse",
                    "schedule", "pathway", "criteria", "ml", "settings"];
let _navT1 = null, _navT2 = null;

function goto(page) {
  const next = document.getElementById("page-" + page);
  if (!next) return;
  const from = current;          // trang đang xem (đúng hơn so query DOM)
  current = page;
  $$(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === page));

  // dọn animation đang dở (bấm nhanh liên tục)
  if (_navT1) { clearTimeout(_navT1); _navT1 = null; }
  if (_navT2) { clearTimeout(_navT2); _navT2 = null; }

  // CHỈ MỘT trang active: gom prev từ .active, đồng thời gỡ leave/enter cũ
  let prev = null;
  $$(".page").forEach(p => {
    p.classList.remove("leave-l", "leave-r", "enter-l", "enter-r");
    if (p !== next && p.classList.contains("active")) {
      if (!prev) prev = p;
      p.classList.remove("active");
    }
  });

  if (prev && from !== page) {
    const forward = PAGE_ORDER.indexOf(page) >= PAGE_ORDER.indexOf(from);
    // trang mới trượt vào bên phải nếu tiến, bên trái nếu lùi — "qua lại" mượt
    prev.classList.add(forward ? "leave-l" : "leave-r");
    const leaving = prev;
    _navT1 = setTimeout(() => { leaving.classList.remove("leave-l", "leave-r"); _navT1 = null; }, 340);
    next.classList.add("active", forward ? "enter-r" : "enter-l");
    _navT2 = setTimeout(() => { next.classList.remove("enter-r", "enter-l"); _navT2 = null; }, 380);
  } else {
    next.classList.add("active");
  }

  if (loaders[page]) loaders[page]();
}

$$("#nav .nav-btn").forEach(btn => btn.addEventListener("click", () => goto(btn.dataset.page)));

/* =========================================================
   1. TỔNG QUAN
   ========================================================= */
loaders.dashboard = async () => {
  try {
    const d = await api("/api/dashboard");
    const s = d.stats || {};
    $("#st-activities").textContent = s.n_activities ?? 0;
    $("#st-verified").textContent = s.n_verified ?? 0;
    $("#st-posts").textContent = s.n_posts ?? 0;
    $("#st-criteria").textContent = s.n_criteria ?? 0;
    $("#st-schedule").textContent = s.n_schedule ?? 0;
    $("#st-done").textContent = s.n_completed ?? 0;

    const p = d.profile || {};
    $("#profile-line").innerHTML = p.student_id
      ? (p.full_name ? `<b>${esc(p.full_name)}</b> · ` : "") +
        `MSSV <b>${esc(p.student_id)}</b> · ${esc(p.semester || "")} · ` +
        `Điểm: <b>${p.current_total_score ?? "chưa có"}</b> / mục tiêu <b>${p.target_score ?? "—"}</b>`
      : "Chưa có hồ sơ — điền thông tin bên dưới.";
    fillProfileForm(p, d.score_type_labels);
    setGreeting((p.full_name || "").trim());

    // tiến độ
    const rows = d.progress_rows || [];
    const box = $("#progress-rows");
    if (!rows.length) {
      box.innerHTML = `<span class="muted">Chưa có dữ liệu tiến độ.</span>`;
    } else {
      box.innerHTML = rows.map(r => {
        const max = Number(r.max_score) || 0;
        const pct = max > 0 ? Math.min(100, Math.round(((Number(r.pred_max) || 0) / max) * 100)) : 0;
        const val = max > 0
          ? `${Number(r.pred_min || 0).toFixed(1)}–${Number(r.pred_max || 0).toFixed(1)} / ${max}đ`
          : `${Number(r.pred_min || 0).toFixed(1)}–${Number(r.pred_max || 0).toFixed(1)}đ`;
        return `<div class="prog-row">
          <span class="prog-name">${esc(r.name || r.criterion_code)}</span>
          <span class="prog-bar"><span class="prog-fill" style="width:${pct}%"></span></span>
          <span class="prog-val">${val}</span>
        </div>`;
      }).join("");
    }
    const t = d.totals || {};
    $("#progress-summary").textContent = d.summary
      ? `${d.summary} · Tổng dự đoán ${Number(t.min ?? 0).toFixed(1)}–${Number(t.max ?? 0).toFixed(1)}đ`
      : "";
  } catch (e) {
    toast("Lỗi tải tổng quan: " + e.message, true);
  }
};

async function runSync() {
  const txt = $("#sync-json").value.trim();
  if (!txt) { setMsg("#sync-msg", "Chưa có dữ liệu JSON.", "err"); return false; }
  let payload;
  try { payload = JSON.parse(txt); }
  catch (e) { setMsg("#sync-msg", "JSON không hợp lệ: " + e.message, "err"); return false; }
  busy($("#btn-sync"), true, "Đang đồng bộ…");
  try {
    const r = await api("/api/sync", { method: "POST", body: { payload } });
    if (!r.ok) { setMsg("#sync-msg", "Lỗi: " + (r.errors || []).join(" · "), "err"); return false; }
    setMsg("#sync-msg", `Đồng bộ OK — ${r.result.n_progress} tiêu chí, ${r.result.n_timetable} tiết TKB.`, "ok");
    toast("Đồng bộ thành công");
    loaders.dashboard();
    return true;
  } catch (e) {
    setMsg("#sync-msg", "Lỗi: " + e.message, "err");
    return false;
  } finally { busy($("#btn-sync"), false); }
}
$("#btn-sync").addEventListener("click", runSync);

$("#btn-sync-file").addEventListener("click", () => $("#sync-file").click());
$("#sync-file").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  $("#sync-json").value = await f.text();
  setMsg("#sync-msg", `Đã nạp ${f.name} — bấm Đồng bộ.`, "info");
});

/* =========================================================
   2. THU THẬP TỰ ĐỘNG
   ========================================================= */
loaders.crawler = async () => {
  try {
    const d = await api("/api/crawler/sources");
    const rows = d.sources || [];
    $("#crawl-sources").innerHTML = rows.length ? `
      <table><thead><tr><th>Nguồn</th><th>Loại</th><th>Trạng thái</th><th>Bài</th></tr></thead>
      <tbody>${rows.map(s => `<tr>
        <td>${esc(s.name)}<br><span class="muted small">${esc(s.url || "")}</span></td>
        <td>${esc(s.source_type || "")}</td>
        <td>${esc(s.connection_status || "—")}</td>
        <td>${s.n_posts ?? "—"}</td>
      </tr>`).join("")}</tbody></table>`
      : `<span class="muted">Chưa có nguồn nào.</span>`;
    const dup = d.duplicates || {};
    if (dup && Object.keys(dup).length) {
      $("#crawl-msg").className = "msg info";
      $("#crawl-msg").textContent =
        `Trùng theo tiêu đề: ${dup.by_title ?? 0} · theo thời gian+địa điểm: ${dup.by_time_location ?? 0}`;
    }
  } catch (e) { toast("Lỗi: " + e.message, true); }
};

$("#btn-crawl").addEventListener("click", async () => {
  busy($("#btn-crawl"), true, "Đang thu thập (30–90 giây)…");
  setMsg("#crawl-msg", "Đang gọi các nguồn công khai của trường…", "info");
  try {
    const r = await api("/api/crawler/run", { method: "POST" });
    const okRows = (r.status || []).filter(x => x["Trạng thái"] === "OK").length;
    $("#crawl-status").innerHTML = `
      <table><thead><tr><th>Nguồn</th><th>Trạng thái</th><th>Số mục</th><th>Giây</th><th>Ghi chú</th></tr></thead>
      <tbody>${(r.status || []).map(x => `<tr>
        <td>${esc(x["Nguồn"])}</td>
        <td>${esc(x["Trạng thái"])}</td>
        <td>${x["Số mục"]}</td>
        <td>${x["Thời gian (s)"]}</td>
        <td class="muted">${esc(x["Ghi chú"] || "")}</td>
      </tr>`).join("")}</tbody></table>`;
    const saved = r.saved || {};
    setMsg("#crawl-msg",
      `Xong: ${okRows}/${(r.status || []).length} nguồn OK · lưu ${saved.n_activities ?? r.n_records} hoạt động` +
      (saved.skipped_past ? ` · bỏ ${saved.skipped_past} mục đã diễn ra` : ""), "ok");
    toast("Thu thập xong");
    loaders.crawler();
  } catch (e) {
    setMsg("#crawl-msg", "Lỗi: " + e.message, "err");
  } finally { busy($("#btn-crawl"), false); }
});

$("#btn-crawl-health").addEventListener("click", async () => {
  busy($("#btn-crawl-health"), true, "Đang kiểm tra…");
  try {
    const r = await api("/api/crawler/health", { method: "POST" });
    $("#crawl-status").innerHTML = `
      <table><thead><tr><th>Nguồn</th><th>URL</th><th>Trạng thái</th><th>Ghi chú</th></tr></thead>
      <tbody>${(r.items || []).map(x => `<tr>
        <td>${esc(x.name || x["Nguồn"] || "")}</td>
        <td class="muted small">${esc(x.url || "")}</td>
        <td>${x.ok ? "✅ Sống" : "⛔ Lỗi"}</td>
        <td class="muted">${esc(x.message || x["Ghi chú"] || "")}</td>
      </tr>`).join("")}</tbody></table>`;
    setMsg("#crawl-msg", "Đã kiểm tra sức khoẻ nguồn.", "ok");
  } catch (e) { setMsg("#crawl-msg", "Lỗi: " + e.message, "err"); }
  finally { busy($("#btn-crawl-health"), false); }
});

$("#btn-purge").addEventListener("click", async () => {
  try {
    const r = await api("/api/activities/purge", { method: "POST" });
    setMsg("#crawl-msg", "Đã dọn: " + JSON.stringify(r.result), "ok");
    toast("Đã dọn hoạt động hết hạn");
  } catch (e) { setMsg("#crawl-msg", "Lỗi: " + e.message, "err"); }
});

$("#btn-merge").addEventListener("click", async () => {
  try {
    const r = await api("/api/activities/merge", { method: "POST" });
    setMsg("#crawl-msg", "Đã gộp: " + JSON.stringify(r.result), "ok");
    toast("Đã gộp hoạt động trùng");
  } catch (e) { setMsg("#crawl-msg", "Lỗi: " + e.message, "err"); }
});

/* =========================================================
   3. THU THẬT OSA
   ========================================================= */
loaders.ingest = () => { /* textarea giữ nguyên state */ };

$("#btn-ingest-clear").addEventListener("click", () => {
  $("#ing-text").value = ""; $("#ing-url").value = "";
  $("#ing-report").hidden = true;
  setMsg("#ing-msg", "", "info");
});

$("#btn-ingest").addEventListener("click", async () => {
  const text = $("#ing-text").value.trim();
  if (text.length < 20) return setMsg("#ing-msg", "Bài đăng quá ngắn (cần ≥ 20 ký tự).", "err");
  busy($("#btn-ingest"), true, "Đang phân tích…");
  try {
    const r = await api("/api/ingest", {
      method: "POST",
      body: {
        text, url: $("#ing-url").value.trim(),
        provider: $("#ai-provider").value,
        api_key: $("#ai-key").value.trim(),
        model: $("#ai-model").value.trim(),
      },
    });
    const rep = r.report || {};
    const act = rep.activity || {};
    const meta = rep.meta || {};
    $("#ing-report").hidden = false;
    $("#ing-report-body").innerHTML = `
      <dl class="report-kv">
        <dt>Nhãn</dt><dd>${labelBadge(rep.relevance_label)}</dd>
        <dt>Tiêu đề</dt><dd>${esc(act.title || "—")}</dd>
        <dt>Thời gian</dt><dd>${esc(act.start_time || "—")} → ${esc(act.end_time || "—")}</dd>
        <dt>Địa điểm</dt><dd>${esc(act.location || "—")} ${esc(act.campus || "")}</dd>
        <dt>Đơn vị</dt><dd>${esc(act.organizer || "—")}</dd>
        <dt>Tiêu chí</dt><dd>${esc(act.criterion_code || "chưa rõ")}</dd>
        <dt>Nguồn AI</dt><dd>${esc(meta.ai_source || "LOCAL")}</dd>
        <dt>ID đã lưu</dt><dd>post #${r.post_id} · activity #${r.activity_id}</dd>
      </dl>`;
    setMsg("#ing-msg", `Đã lưu activity #${r.activity_id}.`, "ok");
    toast("Đã phân tích & lưu");
  } catch (e) {
    setMsg("#ing-msg", "Lỗi: " + e.message, "err");
  } finally { busy($("#btn-ingest"), false); }
});

/* =========================================================
   3b. OCR — nhận diện chữ từ ảnh bài đăng (Tesseract)
   ========================================================= */
$("#btn-ocr").addEventListener("click", () => $("#ocr-file").click());
$("#ocr-file").addEventListener("change", async (ev) => {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  busy($("#btn-ocr"), true, "Đang OCR…");
  setMsg("#ocr-msg", "Đang nhận diện chữ trong ảnh (1–3 giây)…", "info");
  try {
    const fd = new FormData();
    fd.append("file", f);
    const res = await fetch("/api/ocr", { method: "POST", body: fd });
    const d = await res.json().catch(() => null);
    if (!res.ok) throw new Error((d && d.detail) || res.statusText);
    if (!d.text || d.text.length < 10) {
      setMsg("#ocr-msg", "Không đọc được chữ trong ảnh — thử ảnh rõ hơn, sáng hơn.", "err");
      $("#ocr-info").textContent = "";
    } else {
      $("#ing-text").value = d.text;
      $("#ocr-info").textContent =
        `${d.size[0]}×${d.size[1]}px · ${d.ms}ms · ${d.text.length} ký tự · ${d.engine}`;
      setMsg("#ocr-msg", "Đã điền vào ô nội dung — kiểm tra lại rồi bấm Phân tích & lưu.", "ok");
      toast("OCR xong — đã điền chữ");
      $("#ing-text").scrollIntoView({ behavior: "smooth", block: "center" });
    }
  } catch (e) {
    setMsg("#ocr-msg", "Lỗi: " + e.message, "err");
  } finally {
    busy($("#btn-ocr"), false);
    ev.target.value = "";
  }
});

/* =========================================================
   4. KHO HOẠT ĐỘNG
   ========================================================= */
let whItems = [];
let whSelected = null;

loaders.warehouse = () => loadWarehouse();

async function loadWarehouse() {
  try {
    const label = $("#wh-label").value;
    const q = $("#wh-q").value.trim();
    const d = await api(`/api/activities?label=${encodeURIComponent(label)}&q=${encodeURIComponent(q)}`);
    whItems = d.items || [];
    renderWarehouse();
  } catch (e) { toast("Lỗi kho: " + e.message, true); }
}

function renderWarehouse() {
  const box = $("#wh-table");
  if (!whItems.length) { box.innerHTML = `<span class="muted">Không có hoạt động phù hợp.</span>`; return; }
  box.innerHTML = `
    <table><thead><tr>
      <th>#</th><th>Hoạt động</th><th>Thời gian</th><th>Điểm</th><th>Nhãn</th><th></th>
    </tr></thead>
    <tbody>${whItems.map(a => `
      <tr data-id="${a.id}" class="${whSelected === a.id ? "selected" : ""}">
        <td>${a.id}</td>
        <td><b>${esc(a.title)}</b>
          <div class="muted small">${esc(a.organizer || "")} ${a.criterion_code ? "· " + esc(a.criterion_code) : ""}</div>
          ${a.missing_time || a.missing_location || a.missing_content
            ? `<span class="badge b-flag">thiếu ${[
                a.missing_time ? "TG" : "", a.missing_location ? "ĐĐ" : "", a.missing_content ? "ND" : ""
              ].filter(Boolean).join("/")}</span>` : ""}
        </td>
        <td class="small">${esc((a.start_time || "—").slice(0, 16))}</td>
        <td>${esc(a.score_range)}</td>
        <td>${labelBadge(a.label)}${a.done ? ' <span class="badge b-done">✓</span>' : ""}</td>
        <td><button class="btn sm" data-act="open">Mở</button></td>
      </tr>`).join("")}
    </tbody></table>`;
  box.querySelectorAll("tbody tr").forEach(tr =>
    tr.addEventListener("click", () => openDetail(Number(tr.dataset.id))));
}

function openDetail(id) {
  const a = whItems.find(x => x.id === id);
  if (!a) return;
  whSelected = id;
  renderWarehouse();
  $("#wh-detail").hidden = false;
  $("#wh-detail-id").textContent = `#${id}`;
  $("#wh-d-label").value = ["VERIFIED_DRL", "POTENTIAL_DRL", "INSUFFICIENT_INFO", "NOT_RELEVANT"]
    .includes(a.label) ? a.label : "POTENTIAL_DRL";
  $("#wh-d-status").value = ["UNVERIFIED", "NEEDS_HUMAN_REVIEW", "ADMIN_APPROVED", "RULE_CITED"]
    .includes(a.status) ? a.status : "UNVERIFIED";
  $("#btn-wh-done").textContent = a.done ? "Bỏ đánh dấu đã tham gia" : "Đánh dấu đã tham gia";
  $("#wh-detail-body").innerHTML = `
    <dl class="report-kv">
      <dt>Tiêu đề</dt><dd>${esc(a.title)}</dd>
      <dt>Thời gian</dt><dd>${esc(a.start_time || "—")} → ${esc(a.end_time || "—")}</dd>
      <dt>Hạn đăng ký</dt><dd>${esc(a.registration_deadline || "—")}</dd>
      <dt>Địa điểm</dt><dd>${esc(a.location || "—")} ${esc(a.campus || "")}</dd>
      <dt>Điểm ước lượng</dt><dd>${esc(a.score_range)}</dd>
      <dt>Bài gốc</dt><dd>${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">mở liên kết</a>` : "—"}</dd>
    </dl>`;
  $("#wh-detail").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

$("#btn-wh-reload").addEventListener("click", loadWarehouse);
$("#wh-label").addEventListener("change", loadWarehouse);
$("#wh-q").addEventListener("keydown", e => { if (e.key === "Enter") loadWarehouse(); });

$("#btn-wh-save").addEventListener("click", async () => {
  if (!whSelected) return;
  try {
    await api("/api/activity/update", {
      method: "POST",
      body: { id: whSelected, label: $("#wh-d-label").value, status: $("#wh-d-status").value },
    });
    setMsg("#wh-msg", "Đã lưu.", "ok"); toast("Đã lưu thay đổi");
    loadWarehouse();
  } catch (e) { setMsg("#wh-msg", "Lỗi: " + e.message, "err"); }
});

$("#btn-wh-done").addEventListener("click", async () => {
  if (!whSelected) return;
  const a = whItems.find(x => x.id === whSelected);
  try {
    await api("/api/activity/update", {
      method: "POST", body: { id: whSelected, done: !(a && a.done) },
    });
    toast(a && a.done ? "Đã bỏ đánh dấu" : "Đã đánh dấu tham gia");
    loadWarehouse();
  } catch (e) { setMsg("#wh-msg", "Lỗi: " + e.message, "err"); }
});

/* =========================================================
   5. THỜI KHÓA BIỂU — lịch tuần + danh sách
   ========================================================= */
let calView = "month";      // "month" (kiểu Google Calendar) | "week" (lưới giờ)
let calOffset = 0;          // offset tuần đang xem (view week)
let calMonth = null;        // {y, m} đang xem (view month)

function calInitMonth() {
  const n = new Date();
  calMonth = { y: n.getFullYear(), m: n.getMonth() + 1 };
}

async function loadCalendar() {
  try {
    if (calView === "month") {
      if (!calMonth) calInitMonth();
      const d = await api(`/api/schedule/month?year=${calMonth.y}&month=${calMonth.m}`);
      $("#cal-box").innerHTML = d.html;
      $("#cal-label").textContent = d.label;
    } else {
      const d = await api(`/api/schedule/week?offset=${calOffset}`);
      $("#cal-box").innerHTML = d.html;
      const ws = new Date(d.week_start + "T00:00:00");
      const we = new Date(ws); we.setDate(we.getDate() + 6);
      const fmt = x => `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}`;
      $("#cal-label").textContent = `${fmt(ws)} – ${fmt(we)}${calOffset === 0 ? " · tuần này" : ""}`;
    }
  } catch (e) {
    $("#cal-box").innerHTML = `<span class="muted">Lỗi tải lịch: ${esc(e.message)}</span>`;
  }
}

function calShift(dir) {
  if (calView === "month") {
    let { y, m } = calMonth;
    m += dir;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    calMonth = { y, m };
  } else {
    calOffset += dir;
  }
}

function calToday() {
  if (calView === "month") calInitMonth(); else calOffset = 0;
}

function calSetView(v) {
  if (calView === v) return false;
  calView = v;
  $("#cal-v-month").classList.toggle("active", v === "month");
  $("#cal-v-week").classList.toggle("active", v === "week");
  if (v === "month") calInitMonth(); else calOffset = 0;
  return true;
}

loaders.schedule = () => { loadSchedule(); loadCalendar(); };

$("#cal-prev").addEventListener("click", () => { calShift(-1); loadCalendar(); });
$("#cal-next").addEventListener("click", () => { calShift(1); loadCalendar(); });
$("#cal-today").addEventListener("click", () => { calToday(); loadCalendar(); });
$("#cal-v-month").addEventListener("click", () => { if (calSetView("month")) loadCalendar(); });
$("#cal-v-week").addEventListener("click", () => { if (calSetView("week")) loadCalendar(); });

async function loadSchedule() {
  try {
    const d = await api("/api/schedule");
    const rows = d.items || [];
    const box = $("#sc-table");
    if (!rows.length) { box.innerHTML = `<span class="muted">Lịch trống — thêm việc bận ở trên.</span>`; return; }
    const DAY = { MON: "Thứ 2", TUE: "Thứ 3", WED: "Thứ 4", THU: "Thứ 5", FRI: "Thứ 6", SAT: "Thứ 7", SUN: "CN" };
    box.innerHTML = `
      <table><thead><tr><th>Ngày</th><th>Giờ</th><th>Tên</th><th>Loại</th><th></th></tr></thead>
      <tbody>${rows.map(r => `<tr data-id="${r.id}">
        <td>${esc(DAY[r.day_of_week] || r.day_of_week)}</td>
        <td>${esc(r.start_time)}–${esc(r.end_time)}</td>
        <td>${esc(r.course_name)}</td>
        <td>${r.event_type === "personal"
          ? '<span class="badge b-potential">Việc riêng</span>'
          : '<span class="badge b-candidate">Lịch học</span>'}</td>
        <td><button class="btn sm danger" data-del="${r.id}">Xoá</button></td>
      </tr>`).join("")}</tbody></table>`;
    box.querySelectorAll("[data-del]").forEach(b =>
      b.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        try {
          await api("/api/schedule/delete", { method: "POST", body: { id: Number(b.dataset.del) } });
          toast("Đã xoá"); loadSchedule(); loadCalendar();
        } catch (e) { setMsg("#sc-msg", "Lỗi: " + e.message, "err"); }
      }));
  } catch (e) { toast("Lỗi: " + e.message, true); }
}

$("#btn-sc-add").addEventListener("click", async () => {
  const name = $("#sc-name").value.trim();
  if (!name) return setMsg("#sc-msg", "Nhập tên việc / môn học.", "err");
  const s = $("#sc-start").value, e2 = $("#sc-end").value;
  if (!s || !e2 || s >= e2) return setMsg("#sc-msg", "Giờ bắt đầu phải trước giờ kết thúc.", "err");
  try {
    await api("/api/schedule", {
      method: "POST",
      body: {
        course_name: name, day_of_week: $("#sc-day").value,
        start_time: s, end_time: e2, event_type: "personal",
      },
    });
    $("#sc-name").value = "";
    setMsg("#sc-msg", "Đã thêm.", "ok"); toast("Đã thêm vào lịch");
    loadSchedule(); loadCalendar();
  } catch (e) { setMsg("#sc-msg", "Lỗi: " + e.message, "err"); }
});

/* =========================================================
   6. LỘ TRÌNH TỐI ƯU
   ========================================================= */
loaders.pathway = () => {};

$("#btn-optimize").addEventListener("click", async () => {
  busy($("#btn-optimize"), true, "Đang giải…");
  setMsg("#opt-msg", "Đang tính toán lộ trình…", "info");
  try {
    const body = {
      include_past: $("#p-past").checked,
      params: {
        time_budget_minutes: Number($("#p-budget").value) || 600,
        effort_budget: Number($("#p-effort").value) || 40,
        lambda_time: Number($("#p-ltime").value) || 1.0,
        lambda_distance: Number($("#p-ldist").value) || 0.5,
        lambda_difficulty: Number($("#p-ldiff").value) || 0.3,
        home_campus: $("#p-campus").value,
      },
    };
    const r = await api("/optimize", { method: "POST", body });
    $("#opt-result").hidden = false;
    $("#opt-n").textContent = r.net_selection?.n ?? 0;
    $("#opt-gross").textContent = Number(r.net_selection?.total_gross_score ?? 0).toFixed(1);
    $("#opt-net").textContent = Number(r.net_selection?.total_net_value ?? 0).toFixed(2);
    $("#opt-excl").textContent = (r.excluded_conflicts || []).length;

    $("#opt-route").innerHTML = (r.route || []).length ? r.route.map(a => `
      <div class="route-step">
        <span class="pts">${esc(a.net_value ?? "")}</span>
        <div class="ttl">${esc(a.title)}</div>
        <div class="meta">${esc(a.start_time || "")} → ${esc(a.end_time || "")}
          · ${esc(a.criterion_code || "chưa rõ tiêu chí")}
          · ${esc(a.location || "")} ${esc(a.campus || "")}
          · điểm gộp ${esc(String(a.expected_score ?? ""))}</div>
      </div>`).join("")
      : `<span class="muted">Không chọn được hoạt động phù hợp — thử tăng ngân sách.</span>`;

    const cs = r.cost_summary || {};
    $("#opt-cost").innerHTML = Object.entries(cs).map(([k, v]) => {
      if (v === null || typeof v === "object") return "";
      const num = Number(v);
      const val = Number.isFinite(num) ? (Number.isInteger(num) ? num : num.toFixed(2)) : v;
      return `<div class="cost-cell"><div class="ct-label">${esc(k)}</div>
        <span class="ct-value">${esc(String(val))}</span></div>`;
    }).join("");
    setMsg("#opt-msg", `Xong — ${r.route?.length ?? 0} bước trong lộ trình.`, "ok");
    toast("Đã giải xong");
  } catch (e) {
    setMsg("#opt-msg", "Lỗi: " + e.message, "err");
  } finally { busy($("#btn-optimize"), false); }
});

/* =========================================================
   7. QUY CHẾ ĐRL
   ========================================================= */
loaders.criteria = () => loadCriteria();

async function loadCriteria() {
  try {
    const d = await api("/api/criteria");
    const rows = d.items || [];
    const box = $("#crit-table");
    if (!rows.length) {
      box.innerHTML = `<span class="muted">Trống — bấm “Nạp khung quy chế”.</span>`;
      return;
    }
    box.innerHTML = `
      <table><thead><tr><th>Mã</th><th>Tên nhóm</th><th>Trần</th><th>Bắt buộc</th><th>Minh chứng</th></tr></thead>
      <tbody>${rows.map(r => `<tr style="cursor:default">
        <td><b>${esc(r.code)}</b></td>
        <td>${esc(r.name)}</td>
        <td>${r.max_score ?? "—"}đ</td>
        <td>${r.mandatory ? "Có" : "—"}</td>
        <td class="muted small">${esc(r.evidence_required || "—")}</td>
      </tr>`).join("")}</tbody></table>`;
  } catch (e) { toast("Lỗi: " + e.message, true); }
}

$("#btn-framework").addEventListener("click", async () => {
  try {
    const r = await api("/api/criteria/framework", { method: "POST" });
    setMsg("#crit-msg", `Đã nạp ${r.loaded} nhóm tiêu chí.`, "ok");
    toast("Đã nạp khung quy chế");
    loadCriteria();
  } catch (e) { setMsg("#crit-msg", "Lỗi: " + e.message, "err"); }
});
$("#btn-crit-reload").addEventListener("click", loadCriteria);

/* =========================================================
   8. ĐÁNH GIÁ ML
   ========================================================= */
loaders.ml = () => {};

function confTable(labels, matrix) {
  if (!matrix || !matrix.length) return "";
  return `<table><thead><tr><th>thực tế \\ dự đoán</th>${labels.map(l => `<th>${esc(l)}</th>`).join("")}</tr></thead>
    <tbody>${matrix.map((row, i) => `<tr style="cursor:default">
      <th>${esc(labels[i])}</th>${row.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

$("#btn-ml").addEventListener("click", async () => {
  busy($("#btn-ml"), true, "Đang chạy benchmark…");
  setMsg("#ml-msg", "Đang huấn luyện & đánh giá…", "info");
  try {
    const r = await api("/api/ml/run", { method: "POST" });
    $("#ml-result").hidden = false;
    const m = r.metrics_ml || {}, b = r.metrics_baseline || {};
    const cell = (lbl, v) => `<div class="stat"><span class="stat-num">${(v * 100).toFixed(1)}%</span>
      <span class="stat-lbl">${lbl}</span></div>`;
    $("#ml-stats").innerHTML =
      cell("ML · Accuracy", m.accuracy ?? 0) +
      cell("ML · F1 macro", m.f1_macro ?? m.f1 ?? 0) +
      cell("Baseline · Accuracy", b.accuracy ?? 0) +
      cell("Baseline · F1 macro", b.f1_macro ?? b.f1 ?? 0) +
      `<div class="stat"><span class="stat-num">${r.n_train}/${r.n_test}</span><span class="stat-lbl">Train / Test</span></div>`;
    $("#ml-conf").innerHTML = confTable(r.labels, r.confusion_ml);
    $("#ml-conf-bl").innerHTML = confTable(r.labels, r.confusion_baseline);
    $("#ml-report").textContent = r.report_ml || "";
    $("#ml-report-bl").textContent = r.report_baseline || "";
    setMsg("#ml-msg", `Xong — tập ${r.n_train + r.n_test} mẫu.`, "ok");
    toast("Benchmark xong");
  } catch (e) {
    setMsg("#ml-msg", "Lỗi: " + e.message, "err");
  } finally { busy($("#btn-ml"), false); }
});

/* =========================================================
   9. CÀI ĐẶT — giao diện + AI config (lưu localStorage)
   ========================================================= */
function _readSettings() {
  try { return JSON.parse(localStorage.getItem("drl_settings") || "{}"); }
  catch (e) { return {}; }
}

function applySettings(s) {
  document.body.classList.toggle("no-bg", s.bgAnim === false);
  document.body.classList.toggle("no-anim", s.pageAnim === false);
  const t1 = $("#set-bg"), t2 = $("#set-anim");
  if (t1) t1.checked = s.bgAnim !== false;
  if (t2) t2.checked = s.pageAnim !== false;
  const ai = s.ai || {};
  if (ai.provider && $("#ai-provider")) $("#ai-provider").value = ai.provider;
  if (ai.key && $("#ai-key")) $("#ai-key").value = ai.key;
  if (ai.model && $("#ai-model")) $("#ai-model").value = ai.model;
}

function saveSettings() {
  const s = {
    bgAnim: $("#set-bg") ? $("#set-bg").checked : true,
    pageAnim: $("#set-anim") ? $("#set-anim").checked : true,
    ai: {
      provider: $("#ai-provider") ? $("#ai-provider").value : "LOCAL",
      key: $("#ai-key") ? $("#ai-key").value.trim() : "",
      model: $("#ai-model") ? $("#ai-model").value.trim() : "",
    },
  };
  try { localStorage.setItem("drl_settings", JSON.stringify(s)); } catch (e) { /* private mode */ }
  applySettings(s);
  return s;
}

if ($("#set-bg")) $("#set-bg").addEventListener("change", () => {
  saveSettings(); toast("Đã lưu cài đặt giao diện");
});
if ($("#set-anim")) $("#set-anim").addEventListener("change", () => {
  saveSettings(); toast("Đã lưu cài đặt giao diện");
});
if ($("#btn-save-ai")) $("#btn-save-ai").addEventListener("click", () => {
  saveSettings();
  setMsg("#set-msg", "Đã lưu cấu hình AI.", "ok");
  toast("Đã lưu cấu hình AI");
});
if ($("#lnk-ai-settings")) $("#lnk-ai-settings").addEventListener("click", (e) => {
  e.preventDefault(); goto("settings");
});
applySettings(_readSettings());

/* ---------------- khởi động ---------------- */

/* Lời chào theo giờ + ngày (kiểu card "xin chào") */
function setGreeting(name) {
  const now = new Date();
  const hr = now.getHours();
  const part = hr < 12 ? "Chào buổi sáng," : hr < 18 ? "Chào buổi chiều," : "Chào buổi tối,";
  const dateStr = now.toLocaleDateString("vi-VN",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const h = $("#greet-hello"), l = $("#greet-line");
  if (h) h.textContent = name ? `${part} ${name}!` : part;
  if (l) l.textContent = `Hôm nay ${dateStr} — điểm ĐRL, tiến độ và dữ liệu OSA của bạn.`;
}

/* Nền động: bong bóng biển trồi lên chậm (canvas, tự tạm dừng khi ẩn tab) */
function initOceanBg() {
  const cv = document.getElementById("ocean-bg");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = 26;
  let W = 0, H = 0, raf = null;
  const bubbles = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn(atBottom) {
    const r = 6 + Math.random() * 22;
    return {
      x: Math.random() * (W || window.innerWidth),
      y: atBottom ? Math.random() * (H || window.innerHeight)
                  : (H || window.innerHeight) + r + Math.random() * 80,
      r, vy: 0.16 + Math.random() * 0.38,
      wob: Math.random() * Math.PI * 2,
      amp: 5 + Math.random() * 14,
      a: 0.10 + Math.random() * 0.20,
    };
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const b of bubbles) {
      b.y -= b.vy;
      b.wob += 0.012;
      const x = b.x + Math.sin(b.wob) * b.amp;
      if (b.y < -b.r - 12) Object.assign(b, spawn(false));
      const g = ctx.createRadialGradient(x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.1, x, b.y, b.r);
      g.addColorStop(0, `rgba(255,255,255,${Math.min(1, b.a + 0.4)})`);
      g.addColorStop(0.5, `rgba(144,224,239,${b.a})`);
      g.addColorStop(1, `rgba(0,180,216,${b.a * 0.25})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${b.a + 0.3})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  for (let i = 0; i < N; i++) bubbles.push(spawn(true));
  window.addEventListener("resize", resize);
  if (reduce) { frame(); if (raf) cancelAnimationFrame(raf); raf = null; return; }
  frame();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = null; }
    else if (!raf) frame();
  });
}

/* ================= TÀI KHOẢN (SQLite) ================= */
let authUser = null;
let acctMode = "login";
let authCfg = { google_client_id: "", google_ready: false };

async function refreshAuth() {
  try { const d = await api("/api/auth/me"); authUser = d.user || null; }
  catch (_) { authUser = null; }
  renderUserChip();
  renderAccountCard();
}

async function loadAuthCfg() {
  try { authCfg = await api("/api/auth/config") || authCfg; } catch (_) { /* offline */ }
  renderAccountCard();
}

function renderUserChip() {
  const av = $("#uc-avatar"), nm = $("#uc-name"), sub = $("#uc-sub");
  if (!av) return;
  if (authUser) {
    const ini = (authUser.display_name || authUser.username || "?").trim().charAt(0).toUpperCase();
    av.innerHTML = authUser.google_picture
      ? `<img src="${esc(authUser.google_picture)}" alt="">` : esc(ini || "?");
    nm.textContent = authUser.display_name || authUser.username;
    sub.textContent = authUser.email || "đã đăng nhập";
  } else {
    av.textContent = "?";
    nm.textContent = "Đăng nhập";
    sub.textContent = "tạo tài khoản";
  }
}

function gisArea() {
  const gLogo = `<svg class="glogo" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
  if (authCfg.google_ready) return `<div class="gis-wrap"><div id="gis-btn"></div></div>`;
  return `
    <button class="btn-google big" type="button" data-action="show-gis-setup">
      ${gLogo} Tiếp tục với Google
    </button>
    <div id="gis-setup" class="gis-setup" hidden>
      <div class="fld">
        <label>Google Client ID (Web)</label>
        <input id="gis-client-id" type="text" placeholder="xxxx.apps.googleusercontent.com"
               value="${esc(authCfg.google_client_id || "")}">
      </div>
      <div class="acct-actions">
        <button class="btn2" type="button" data-action="save-gis">Lưu Client ID</button>
      </div>
      ${gisHelp()}
    </div>`;
}

function gisHelp() {
  if (authCfg.google_ready) return "";
  return `<div class="acct-hint">Chưa có? Google Cloud Console → APIs &amp; Credentials →
    Create credentials → OAuth client ID → Web application → thêm origin trang này.
    Dán Client ID vào ô trên rồi <strong>Lưu</strong> — hiệu lực ngay, không cần khởi động lại.</div>`;
}

function initGis() {
  if (!authCfg.google_ready) return;
  if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
  const box = document.getElementById("gis-btn");
  if (!box) return;
  const key = authCfg.google_client_id + (authUser ? "|in" : "|out");
  if (box.dataset.done === key) return;
  try {
    window.google.accounts.id.initialize({
      client_id: authCfg.google_client_id,
      callback: onGoogleCred,
    });
    box.innerHTML = "";
    window.google.accounts.id.renderButton(box, {
      theme: "outline", size: "medium", text: "signin_with",
      locale: "vi", width: 250,
    });
    box.dataset.done = key;
  } catch (e) { console.warn("GIS:", e); }
}

async function onGoogleCred(resp) {
  try {
    const d = await api("/api/auth/google", { method: "POST", body: { credential: resp.credential } });
    toast(d.linked ? "Đã liên kết Google vào tài khoản!"
                   : `Đăng nhập thành công — ${d.user.display_name || d.user.username}`);
    await refreshAuth();
  } catch (e) { toast(e.message, true); }
}

function renderAccountCard() {
  const box = $("#account-body");
  if (!box) return;
  if (!authUser) {
    box.innerHTML = `
      <div class="gis-primary">${gisArea()}</div>
      <div class="or-div"><span>hoặc</span></div>
      <div class="seg">
        <button type="button" data-seg="login" class="${acctMode === "login" ? "on" : ""}">Đăng nhập</button>
        <button type="button" data-seg="register" class="${acctMode === "register" ? "on" : ""}">Tạo tài khoản</button>
      </div>
      <form data-form="${acctMode}">
        ${acctMode === "register" ? `
        <div class="field-row">
          <div class="fld"><label>Tên hiển thị</label>
            <input name="display_name" type="text" autocomplete="name" placeholder="Nguyễn Văn A"></div>
          <div class="fld"><label>Email</label>
            <input name="email" type="email" autocomplete="email" placeholder="ban@hcmus.edu.vn"></div>
        </div>` : ""}
        <div class="field-row">
          <div class="fld"><label>Tên đăng nhập</label>
            <input name="username" type="text" required autocomplete="username" placeholder="duong.2312"></div>
          <div class="fld"><label>Mật khẩu</label>
            <input name="password" type="password" required minlength="6"
                   autocomplete="${acctMode === "login" ? "current-password" : "new-password"}"
                   placeholder="Tối thiểu 6 ký tự"></div>
        </div>
        <div class="acct-actions">
          <button class="btn" type="submit">${acctMode === "login" ? "Đăng nhập" : "Tạo tài khoản"}</button>
        </div>
      </form>`;
  } else {
    const u = authUser;
    const ini = (u.display_name || u.username || "?").trim().charAt(0).toUpperCase();
    box.innerHTML = `
      <div class="acct-head">
        <div class="acct-av">${u.google_picture
          ? `<img src="${esc(u.google_picture)}" alt="">` : esc(ini || "?")}</div>
        <div class="hi">
          <strong>${esc(u.display_name || u.username)}${u.google_linked ? `<span class="g-badge">Google</span>` : ""}</strong>
          <span>@${esc(u.username)}${u.email ? " · " + esc(u.email) : ""}</span>
        </div>
      </div>
      <form data-form="profile">
        <div class="field-row">
          <div class="fld"><label>Tên hiển thị</label>
            <input name="display_name" type="text" value="${esc(u.display_name || "")}"></div>
          <div class="fld"><label>Email</label>
            <input name="email" type="email" value="${esc(u.email || "")}"></div>
        </div>
        <div class="acct-actions"><button class="btn" type="submit">Lưu thông tin</button></div>
      </form>
      <hr class="acct-sep">
      <form data-form="${u.has_password ? "password" : "set-password"}">
        <div class="field-row">
          ${u.has_password ? `<div class="fld"><label>Mật khẩu hiện tại</label>
            <input name="old_password" type="password" required autocomplete="current-password"></div>` : ""}
          <div class="fld"><label>${u.has_password ? "Mật khẩu mới" : "Đặt mật khẩu (lần đầu)"}</label>
            <input name="${u.has_password ? "new_password" : "password"}" type="password" required
                   minlength="6" autocomplete="new-password"></div>
        </div>
        <div class="acct-actions">
          <button class="btn2" type="submit">${u.has_password ? "Đổi mật khẩu" : "Đặt mật khẩu"}</button>
        </div>
      </form>
      <hr class="acct-sep">
      <div class="acct-actions">
        ${u.google_linked
          ? `<button class="btn-google" type="button" data-action="unlink-google">Ngắt kết nối Google</button>`
          : gisArea()}
        <button class="btn2" type="button" data-action="logout">Đăng xuất</button>
      </div>
      <div class="acct-hint">${u.google_linked
        ? "Google đã liên kết — đăng nhập nhanh bằng tài khoản Google."
        : "Liên kết Google để đăng nhập bằng tài khoản Google."}</div>
      ${u.google_linked ? "" : gisHelp()}
      <hr class="acct-sep">
      <div class="danger-zone">
        <h4>Xóa tài khoản</h4>
        <form data-form="delete">
          <div class="field-row">
            <div class="fld"><label>${u.has_password
              ? "Nhập mật khẩu để xác nhận"
              : "Mật khẩu xác nhận (bỏ trống nếu chưa đặt)"}</label>
              <input name="password" type="password" ${u.has_password ? "required" : ""}
                     autocomplete="current-password"></div>
          </div>
          <div class="acct-actions">
            <button class="btn2" type="submit"
              style="color:var(--bad);border-color:var(--bad)">Xóa vĩnh viễn</button>
          </div>
        </form>
      </div>`;
  }
  initGis();
}

(function authEvents() {
  const card = $("#account-card");
  if (!card) return;

  card.addEventListener("click", async (e) => {
    const seg = e.target.closest("[data-seg]");
    if (seg) { acctMode = seg.dataset.seg; renderAccountCard(); return; }
    const act = e.target.closest("[data-action]");
    if (!act) return;
    const a = act.dataset.action;
    try {
      if (a === "show-gis-setup") {
        const box = $("#gis-setup");
        if (box) {
          box.hidden = !box.hidden;
          if (!box.hidden) $("#gis-client-id")?.focus();
        }
        return;
      }
      if (a === "logout") {
        await api("/api/auth/logout", { method: "POST" });
        toast("Đã đăng xuất."); acctMode = "login";
        await refreshAuth();
      } else if (a === "unlink-google") {
        await api("/api/auth/unlink-google", { method: "POST" });
        toast("Đã ngắt kết nối Google."); await refreshAuth();
      } else if (a === "save-gis") {
        const cid = ($("#gis-client-id")?.value || "").trim();
        authCfg = await api("/api/auth/google-config", { method: "POST", body: { client_id: cid } });
        toast(cid ? "Đã lưu Google Client ID." : "Đã xóa Google Client ID.");
        renderAccountCard();
      }
    } catch (err) { toast(err.message, true); }
  });

  card.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const kind = form.dataset.form;
    const fd = {};
    new FormData(form).forEach((v, k) => { fd[k] = v; });
    try {
      if (kind === "login") {
        const d = await api("/api/auth/login", { method: "POST", body: fd });
        toast(`Xin chào, ${d.user.display_name || d.user.username}!`);
      } else if (kind === "register") {
        const d = await api("/api/auth/register", { method: "POST", body: fd });
        toast(`Tạo tài khoản thành công — xin chào ${d.user.display_name || d.user.username}!`);
      } else if (kind === "profile") {
        await api("/api/auth/profile", { method: "PUT", body: fd });
        toast("Đã lưu thông tin.");
      } else if (kind === "password") {
        await api("/api/auth/password", { method: "POST", body: fd });
        toast("Đã đổi mật khẩu.");
      } else if (kind === "set-password") {
        await api("/api/auth/set-password", { method: "POST", body: { password: fd.password } });
        toast("Đã đặt mật khẩu.");
      } else if (kind === "delete") {
        if (!confirm("Tài khoản sẽ bị XÓA VĨNH VIỄN. Tiếp tục?")) return;
        await api("/api/auth/delete", { method: "POST", body: { password: fd.password || "" } });
        toast("Đã xóa tài khoản."); acctMode = "login";
      } else return;
      await refreshAuth();
    } catch (err) { toast(err.message, true); }
  });
})();

$("#user-chip")?.addEventListener("click", () => {
  goto("settings");
  setTimeout(() => $("#account-card")?.scrollIntoView({ behavior: "smooth", block: "start" }), 420);
});

/* ---- Hồ sơ sinh viên: điền + lưu ---- */
function fillProfileForm(p, labels) {
  const f = $("#profile-form");
  if (!f) return;
  try {
    f.elements.student_id.value = p.student_id ?? "";
    f.elements.full_name.value = p.full_name ?? "";
    f.elements.faculty.value = p.faculty ?? "";
    f.elements.semester.value = p.semester ?? "";
    f.elements.current_total_score.value = p.current_total_score ?? "";
    f.elements.target_score.value = p.target_score ?? "";
    const sel = f.elements.score_type;
    const labs = labels && Object.keys(labels).length
      ? labels : { "SELF_DECLARED": "Tự khai chưa xác minh" };
    sel.innerHTML = Object.entries(labs)
      .map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("");
    sel.value = p.score_type || "SELF_DECLARED";
    if (!sel.value) sel.selectedIndex = 0;
    const up = $("#profile-updated");
    if (up) up.textContent = p.updated_at
      ? `Cập nhật: ${String(p.updated_at).slice(0, 16).replace("T", " ")}` : "";
  } catch (_) { /* form chưa sẵn sàng */ }
}

$("#profile-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = {};
  new FormData(e.target).forEach((v, k) => { fd[k] = v; });
  try {
    await api("/api/profile", { method: "PUT", body: fd });
    setMsg("#profile-msg", "Đã lưu hồ sơ.", "ok");
    toast("Đã lưu hồ sơ sinh viên");
    loaders.dashboard();
  } catch (err) {
    setMsg("#profile-msg", "Lỗi: " + err.message, "err");
  }
});

/* ---- Kéo-thả file JSON vào trang → nạp + đồng bộ tự động ---- */
(function dragDropSync() {
  const ov = $("#drop-overlay");
  if (!ov) return;
  let depth = 0;
  const hasFiles = (e) => e.dataTransfer &&
    Array.from(e.dataTransfer.types || []).includes("Files");
  window.addEventListener("dragenter", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth++; ov.classList.add("on");
  });
  window.addEventListener("dragover", (e) => {
    if (hasFiles(e)) e.preventDefault();
  });
  window.addEventListener("dragleave", () => {
    depth = Math.max(0, depth - 1);
    if (!depth) ov.classList.remove("on");
  });
  window.addEventListener("drop", async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; ov.classList.remove("on");
    const f = e.dataTransfer.files[0];
    if (!f) return;
    if (!/\.json$/i.test(f.name) && f.type !== "application/json") {
      toast("Chỉ nhận file JSON (hcmus_sync.json).", true);
      return;
    }
    try {
      const text = await f.text();
      if (current !== "dashboard") goto("dashboard");
      $("#sync-json").value = text;
      setMsg("#sync-msg", `Đã nạp ${f.name} — đang đồng bộ…`, "info");
      const ok = await runSync();
      if (ok) toast(`Đã kéo ${f.name} và đồng bộ tự động`);
    } catch (err) {
      toast("Lỗi đọc file: " + err.message, true);
    }
  });
})();

window.addEventListener("load", () => {
  [300, 1500, 4000].forEach((t) => setTimeout(initGis, t));
});

setGreeting();
initOceanBg();
refreshAuth();
loadAuthCfg();
goto("dashboard");
