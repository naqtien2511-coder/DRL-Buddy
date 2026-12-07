import WorkspaceStickerIcon from "./WorkspaceStickerIcon.jsx";
import { useEffect, useId, useRef, useState } from "react";
import { api } from "../services/api.js";
import { validationMessage } from "../services/friendlyError.mjs";
import { useToast } from "../context/ToastContext.jsx";
import ScoreCompletion from "./ScoreCompletion.jsx";
import { Save, ContactRound, SlidersHorizontal } from "lucide-react";

const profileValues=profile=>({
  student_id: profile?.student_id || "",
  semester: profile?.semester || "",
  full_name: profile?.full_name || "",
  faculty: profile?.faculty || "",
  current_total_score: profile?.current_total_score ?? "",
  score_type: profile?.score_type || "SELF_DECLARED",
  target_score: profile?.target_score ?? 90,
  officer_role: profile?.officer_role || 'none',
  officer_assessment: profile?.officer_assessment || 'not_assessed',
  officer_score_status: profile?.officer_score_status || 'unknown',
});

/** Thẻ hồ sơ + THANH TIẾN ĐỘ: Điểm hiện tại / Mục tiêu (90). */
export default function ProfileCard({ profile, labels, onSaved, loading=false, accountUser }) {
  const toast = useToast();
  const hintId=useId(),studentRef=useRef(null),semesterRef=useRef(null);
  const [missing,setMissing]=useState([]);
  const googleName=(accountUser?.google_linked||accountUser?.google_email)?String(accountUser.display_name||'').trim():'';
  const googlePreview=googleName.replace(/\s*\([^)]*\)\s*$/u,'').trim()||googleName;
  const [f, setF] = useState(()=>profileValues(profile));
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(!!profile&&!loading);

  useEffect(() => {
    if (profile && !loaded) {
      setF(profileValues(profile));
      setLoaded(true);
    }
  }, [profile, loaded]);

  const set = (k) => (e) => {const value=e.target.value;setF(x=>({...x,[k]:value,...(['student_id','semester','current_total_score'].includes(k)?{officer_score_status:'unknown',...(['student_id','semester'].includes(k)?{officer_assessment:'not_assessed'}:{})}:{})}));if(value.trim())setMissing(keys=>keys.filter(key=>key!==k));};

  const score = Number(f.current_total_score) || 0;
  const target = Number(f.target_score) || 90;

  const save = async () => {
    if(loading||saving)return;
    const required=["student_id","semester"].filter(key=>!f[key].trim());
    setMissing(required);
    if(required.length){toast(validationMessage(required.map(key=>({loc:["body",key],type:"missing"}))),"err");(required[0]==="student_id"?studentRef:semesterRef).current?.focus();return;}
    setSaving(true);
    try {
      await api.put("/profile", {
        student_id: f.student_id.trim(),
        semester: f.semester.trim(),
        full_name: f.full_name,
        faculty: f.faculty,
        current_total_score: f.current_total_score === '' ? null : Number(f.current_total_score),
        score_type: f.score_type,
        target_score: Number(f.target_score) || 90,
        officer_role: f.officer_role,
        officer_assessment: f.officer_assessment,
        officer_score_status: f.officer_score_status,
      });
      toast("Đã lưu hồ sơ sinh viên", "ok");
      onSaved?.();
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setSaving(false);
    }
  };

  const isLoading=loading||!loaded;

  return (
    <section className={`card profile-card workspace-card overflow-hidden p-5 sm:p-6 ${isLoading?"profile-is-loading":""}`} aria-labelledby="profile-title" aria-label={isLoading?"Đang tải hồ sơ":undefined} aria-busy={isLoading} inert={isLoading?"":undefined}>
      <header className="workspace-heading">
        <span className="workspace-icon profile-icon"><WorkspaceStickerIcon kind="account"/></span>
        <div>
          <h2 id="profile-title">Hồ sơ sinh viên</h2>

        </div>
      </header>

      <ScoreCompletion score={score} target={target} />

      <div className="profile-fields mt-5 grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="fld">
            <span>Mã số sinh viên <span className="text-red-500">*</span></span>
            <input ref={studentRef} aria-required="true" aria-invalid={missing.includes("student_id")} aria-describedby={missing.includes("student_id")?`${hintId}-student-error`:undefined} className="input" value={f.student_id} onChange={set("student_id")} placeholder="00000002" autoComplete="off" />
            {missing.includes("student_id")&&<small id={`${hintId}-student-error`} className="profile-validation-hint">Bạn chưa điền mã số sinh viên nè.</small>}
          </label>
          <label className="fld">
            <span>Học kỳ <span className="text-red-500">*</span></span>
            <input ref={semesterRef} aria-required="true" aria-invalid={missing.includes("semester")} aria-describedby={missing.includes("semester")?`${hintId}-semester-error`:undefined} className="input" value={f.semester} onChange={set("semester")} placeholder="HK1_2026_2027" />
            {missing.includes("semester")&&<small id={`${hintId}-semester-error`} className="profile-validation-hint">Bạn điền thêm học kỳ giúp Sóng nhé.</small>}
          </label>
          <label className="fld">
            <span>Họ và tên</span>
            <span className={`profile-name-row ${googleName&&!f.full_name?'has-suggestion':''}`}><input className="input" aria-label="Họ và tên" value={f.full_name} onChange={set("full_name")} placeholder={googlePreview||"Tên của bạn"} title={!f.full_name&&googleName?googleName:undefined} autoComplete="name" aria-describedby={googleName&&!f.full_name?`${hintId}-name`:undefined} />{googleName&&!f.full_name&&<button type="button" className="profile-name-accept" onClick={()=>setF(previous=>({...previous,full_name:googleName}))} aria-label={`Dùng tên Google: ${googleName}`}>Gợi ý</button>}</span>
            <small id={`${hintId}-name`} className="profile-field-hint">{googleName&&!f.full_name?'Bấm Gợi ý để dùng tên Google.':null}</small>
          </label>
          <label className="fld">
            <span>Khoa</span>
            <input className="input" aria-label="Khoa" value={f.faculty} onChange={set("faculty")} placeholder="Khoa đang theo học" />

          </label>
        </div>
        <fieldset id="account-goal" tabIndex={-1} className="profile-score-fields min-w-0">
          <legend><SlidersHorizontal size={13} aria-hidden="true" /> Điểm &amp; mục tiêu</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="fld">
              Điểm hiện tại
              <input className="input" type="number" step="0.01" min="0" max="100" value={f.current_total_score} onChange={set("current_total_score")} />
            </label>
            <label className="fld">
              Mục tiêu ĐRL
              <input className="input profile-goal-input" type="number" min="0" max="100" value={f.target_score} onChange={set("target_score")} />
            </label>
            <label className="fld col-span-2">
              Loại điểm
              <select className="input" value={f.score_type} onChange={set("score_type")}>
                {Object.entries(labels || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
        </fieldset>
        <details className="account-form-help officer-declaration" data-testid="officer-declaration">
          <summary>Công tác cán bộ lớp <span className="text-muted">· tùy chọn</span></summary>
          <div className="grid gap-3 mt-3">
            <p className="text-xs text-muted">Tự khai cho học kỳ <b>{f.semester || 'đang nhập'}</b>, không phải xác nhận của trường.</p>
            <label className="fld"><span>Vai trò</span><select className="input" aria-label="Vai trò cán bộ" value={f.officer_role} onChange={e=>setF(x=>({...x,officer_role:e.target.value,officer_assessment:'not_assessed',officer_score_status:'unknown'}))}><option value="none">Không giữ chức vụ</option><option value="class_committee">Thành viên Ban cán sự lớp</option><option value="union_association">Cán bộ Đoàn / Hội</option><option value="other">Vai trò khác</option></select></label>
            {f.officer_role==='class_committee' ? <>
              <label className="fld"><span>Kết quả tại học kỳ đánh giá này</span><select className="input" aria-label="Đánh giá cán bộ lớp" value={f.officer_assessment} onChange={e=>setF(x=>({...x,officer_assessment:e.target.value,officer_score_status:'unknown'}))}><option value="not_assessed">Chưa đánh giá / không phải học kỳ đánh giá</option><option value="completed_well">Hoàn thành tốt nhiệm vụ</option><option value="completed_excellent">Hoàn thành xuất sắc nhiệm vụ</option><option value="not_completed">Chưa đạt mức hoàn thành tốt</option></select></label>
              {['completed_well','completed_excellent'].includes(f.officer_assessment)&&<label className="fld"><span>Điểm mục 4.7 trong dữ liệu hiện tại</span><select className="input" aria-label="Trạng thái điểm cán bộ" value={f.officer_score_status} onChange={set('officer_score_status')}><option value="unknown">Chưa rõ — chưa cộng dự kiến</option><option value="included">Đã tính — không cộng lại</option><option value="not_included">Tôi xác nhận chưa được tính</option></select></label>}
            </> : f.officer_role!=='none'&&<p className="text-xs text-muted">Vai trò này không tự động được +10 theo mục 4.7.</p>}
            <p className="officer-forecast-note text-xs leading-relaxed" role="status">{f.officer_role==='class_committee'&&['completed_well','completed_excellent'].includes(f.officer_assessment)&&f.officer_score_status==='not_included' ? 'Sau khi lưu: dự kiến +10 điểm nhóm 4, mục 4.7 (trần nhóm 25). Chưa được trường xác nhận.' : f.officer_score_status==='included' ? 'Không cộng lại điểm đã có trong dữ liệu.' : 'Chưa cộng điểm. Chỉ đủ chức vụ thôi chưa đủ điều kiện mục 4.7.'}</p>
            <p className="text-xs text-muted">Đồng bộ điểm mới sẽ yêu cầu xác nhận lại để tránh tính trùng.</p>
          </div>
        </details>
        <button className="btn btn-primary profile-save w-full" onClick={save} disabled={saving}>
          <Save size={16} /> {saving ? "Đang lưu…" : "Lưu hồ sơ"}
        </button>
        <details className="account-form-help"><summary>Lưu ý về điểm tự khai</summary><p>Chỉ dùng để gợi ý, không thay thế điểm chính thức.</p></details>
      </div>
    </section>
  );
}
