import WorkspaceStickerIcon from "./WorkspaceStickerIcon.jsx";
import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import Skeleton from "./Skeleton.jsx";
import ScoreCompletion from "./ScoreCompletion.jsx";
import { Save, ContactRound, SlidersHorizontal } from "lucide-react";

const DEFAULTS = {
  student_id: "",
  semester: "",
  full_name: "",
  faculty: "",
  current_total_score: "",
  score_type: "SELF_DECLARED",
  target_score: "90",
};

/** Thẻ hồ sơ + THANH TIẾN ĐỘ: Điểm hiện tại / Mục tiêu (90). */
export default function ProfileCard({ profile, labels, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (profile && !loaded) {
      setF({
        student_id: profile.student_id || "",
        semester: profile.semester || "",
        full_name: profile.full_name || "",
        faculty: profile.faculty || "",
        current_total_score: profile.current_total_score ?? "",
        score_type: profile.score_type || "SELF_DECLARED",
        target_score: profile.target_score ?? 90,
      });
      setLoaded(true);
    }
  }, [profile, loaded]);

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const score = Number(f.current_total_score) || 0;
  const target = Number(f.target_score) || 90;

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/profile", {
        student_id: f.student_id,
        semester: f.semester,
        full_name: f.full_name,
        faculty: f.faculty,
        current_total_score: Number(f.current_total_score) || 0,
        score_type: f.score_type,
        target_score: Number(f.target_score) || 90,
      });
      toast("Đã lưu hồ sơ sinh viên", "ok");
      onSaved?.();
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setSaving(false);
    }
  };

  if (!loaded)
    return (
      <div className="card p-5">
        <Skeleton className="h-4 w-40" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
      </div>
    );

  return (
    <section className="card profile-card workspace-card overflow-hidden p-5 sm:p-6" aria-labelledby="profile-title">
      <header className="workspace-heading">
        <span className="workspace-icon profile-icon"><WorkspaceStickerIcon kind="account"/></span>
        <div>
          <h2 id="profile-title">HỒ SƠ SINH VIÊN</h2>
          <p>(Sinh viên tự điền)</p>
        </div>
      </header>

      <ScoreCompletion score={score} target={target} />

      <div className="profile-fields mt-5 grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="fld">
            <span>Mã số sinh viên <span className="text-red-500">*</span></span>
            <input className="input" value={f.student_id} onChange={set("student_id")} placeholder="00000002" autoComplete="off" />
          </label>
          <label className="fld">
            <span>Học kỳ <span className="text-red-500">*</span></span>
            <input className="input" value={f.semester} onChange={set("semester")} placeholder="HK1_2026_2027" />
          </label>
          <label className="fld">
            Họ và tên
            <input className="input" value={f.full_name} onChange={set("full_name")} placeholder="Tên của bạn" autoComplete="name" />
          </label>
          <label className="fld">
            Khoa
            <input className="input" value={f.faculty} onChange={set("faculty")} placeholder="Khoa đang theo học" />
          </label>
        </div>
        <fieldset className="profile-score-fields min-w-0">
          <legend><SlidersHorizontal size={13} aria-hidden="true" /> Điểm &amp; mục tiêu</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="fld">
              Điểm hiện tại
              <input className="input" type="number" step="0.01" min="0" max="100" value={f.current_total_score} onChange={set("current_total_score")} />
            </label>
            <label className="fld">
              Mục tiêu ĐRL
              <input className="input" type="number" min="0" max="100" value={f.target_score} onChange={set("target_score")} />
            </label>
            <label className="fld col-span-2">
              Loại điểm
              <select className="input" value={f.score_type} onChange={set("score_type")}>
                {Object.entries(labels || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
        </fieldset>
        <button className="btn btn-primary profile-save w-full" onClick={save} disabled={saving}>
          <Save size={16} /> {saving ? "Đang lưu…" : "Lưu hồ sơ"}
        </button>
        <p className="workspace-note text-center">Điểm tự khai dùng để gợi ý, không thay thế điểm chính thức.</p>
      </div>
    </section>
  );
}
