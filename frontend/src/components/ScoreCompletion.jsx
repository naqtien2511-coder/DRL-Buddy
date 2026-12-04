import { useEffect, useRef, useState } from "react";
import { Check, Trophy } from "lucide-react";

export default function ScoreCompletion({ score, target }) {
  const percent = Math.max(0, Math.min(score >= target ? 100 : 99, Math.round(score / target * 100)));
  const [display, setDisplay] = useState(0);
  const previous = useRef(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    const start = performance.now(), from = previous.current;
    const stop = () => { cancelAnimationFrame(frame); previous.current = percent; setDisplay(percent); };
    const motionOff = () => {
      try { return JSON.parse(localStorage.getItem("drl_settings") || "{}").pageAnim === false; }
      catch { return false; }
    };
    if (media.matches || motionOff()) { stop(); return; }
    const settingsChange = () => { if (motionOff()) stop(); };
    const tick = now => {
      const t = Math.min(1, (now - start) / 280);
      const value = from + (percent - from) * (1 - Math.pow(1 - t, 3));
      previous.current = value; setDisplay(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    media.addEventListener("change", stop);
    window.addEventListener("settings:changed", settingsChange);
    window.addEventListener("storage", settingsChange);
    return () => {
      cancelAnimationFrame(frame); media.removeEventListener("change", stop);
      window.removeEventListener("settings:changed", settingsChange);
      window.removeEventListener("storage", settingsChange);
    };
  }, [percent]);
  const complete = percent === 100;
  return (
    <section className={`score-completion mt-4 ${complete ? "is-complete" : ""}`} aria-label="Tiến độ mục tiêu điểm rèn luyện">
      <div className="score-heading">
        <h3>Mục tiêu ĐRL</h3>
        <span className="score-numbers"><strong>{score}</strong><span> / {target} điểm</span></span>
      </div>
      <div className="score-track" role="progressbar" aria-label="Hoàn thành mục tiêu điểm" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`${score} trên ${target} điểm, ${percent}% mục tiêu`}>
        <div className="score-fill" style={{ width: `${display}%` }}><i aria-hidden="true" /></div>
      </div>
      <p className="score-caption">
        {complete ? <><Check size={15} strokeWidth={3} aria-hidden="true" />Mục tiêu đã hoàn thành</> : <><Trophy size={13} className="score-caption-icon" aria-hidden="true" /><span>Còn {Math.max(0, Math.round((target - score) * 100) / 100)} điểm nữa, cố lên!</span></>}
      </p>
    </section>
  );
}
