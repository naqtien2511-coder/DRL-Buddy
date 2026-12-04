import { useEffect, useRef, useState } from "react";
import Whale from "./Whale.jsx";
import "./mascot-motion.css";

const LIMIT = 12;
const lines = ["Chạm vào mình để làm quen nhé!", "Hehe, nhột quá!", "Pop! Thêm một chút động lực nè!", "Bạn đúng là người bạn vui tính!", "Cho mình thở một chút nha…"];
const bubbles = [[-62,-43,9],[-40,-72,6],[-12,-88,10],[26,-79,7],[58,-54,10],[66,-12,6],[-57,0,7]];

export default function InteractiveWhale({ compact = false, mini = false, motion = true, arriving = false, role = "dashboard" }) {
  const [taps, setTaps] = useState(0);
  const [splash, setSplash] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const resting = taps >= LIMIT;
  const recovery = useRef(null);
  const speechTimer = useRef(null);
  const popAnimation = useRef(null);
  const body = useRef(null);
  useEffect(() => {
    if (resting) recovery.current = setTimeout(() => { setTaps(0); setSplash(0); setSpeaking(false); }, 12000);
    return () => clearTimeout(recovery.current);
  }, [resting]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { popAnimation.current?.cancel(); setSplash(0); };
    const reduce = () => { if (media.matches) stop(); };
    media.addEventListener("change", reduce);
    window.addEventListener("settings:changed", stop);
    return () => { clearTimeout(speechTimer.current); popAnimation.current?.cancel(); media.removeEventListener("change", reduce); window.removeEventListener("settings:changed", stop); };
  }, []);
  const mood = resting ? "sleepy" : taps >= 8 ? "tired" : "happy";
  const message = resting ? "Mình mệt rồi, cho mình ngủ 12 giây nha!" : lines[taps === 0 ? 0 : taps < 3 ? 1 : taps < 5 ? 2 : taps < 8 ? 3 : 4];
  const play = () => {
    if (resting) return;
    setTaps(t => Math.min(LIMIT, t + 1));
    setSpeaking(true);
    clearTimeout(speechTimer.current);
    speechTimer.current = setTimeout(() => setSpeaking(false), 2100);
    const enabled = motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && document.querySelector("[data-buddy-motion]")?.dataset.buddyMotion !== "off";
    if (!enabled || !body.current) { setSplash(0); return; }
    const characterMoves = {
      warehouse: [7, -7], crawler: [4, 9], ingest: [5, -4],
      schedule: [6, 4], pathway: [14, -8], criteria: [4, -3],
      ml: [8, 5], settings: [5, -9], account: [9, 4],
    };
    const [lift, tilt] = characterMoves[role] || [10, 6];
    const current = getComputedStyle(body.current).transform;
    popAnimation.current?.cancel();
    popAnimation.current = body.current.animate([
      { transform: current === "none" ? "scale(1)" : current, offset: 0 },
      { transform: "translateY(3px) scale(1.08,.86) rotate(-3deg)", offset: .13 },
      { transform: `translateY(-${lift}px) scale(.96,1.14) rotate(${tilt}deg)`, offset: .36 },
      { transform: "translateY(1px) scale(1.06,.96) rotate(-3deg)", offset: .62 },
      { transform: "translateY(-2px) scale(.99,1.03) rotate(1deg)", offset: .82 },
      { transform: "translateY(0) scale(1) rotate(0)", offset: 1 },
    ], { duration: 620, easing: "cubic-bezier(.22,.8,.25,1)" });
    setSplash(s => s + 1);
  };
  return <div className={`interactive-buddy mascot-alive ${compact ? "is-compact" : ""} ${mini ? "is-mini" : ""} ${motion ? "" : "no-buddy-motion"} ${arriving ? "banner-buddy-arriving" : ""}`} data-role={role} data-mood={mood} data-taps={taps} data-speaking={speaking || resting}>
    <div className="buddy-speech" role="status" aria-live="polite" aria-atomic="true">{message}</div>
    <button className="buddy-play" type="button" aria-label={resting ? "Buddy đang nghỉ" : "Chơi với Buddy"} aria-disabled={resting} onClick={play}>
      <span className="buddy-whale-float"><span className="buddy-pop-body" ref={body}><Whale className="buddy-whale-mascot" mood={mood} role={role} /></span></span>
      {splash > 0 && !resting && <span key={splash} className="buddy-pop-burst" aria-hidden="true" onAnimationEnd={event => { if (event.animationName === "buddyPopRipple") setSplash(current => current === splash ? 0 : current); }}>
        <span className="buddy-pop-ring" />
        {bubbles.map(([x,y,size],i) => <i key={i} style={{ "--bubble-x": `${x}px`, "--bubble-y": `${y}px`, "--bubble-size": `${size}px` }} />)}
      </span>}
      {resting && <span className="buddy-zzz" aria-hidden="true">z Z z</span>}
    </button>
    <div className="buddy-energy" aria-label={`Năng lượng Buddy: ${Math.max(0, Math.round((LIMIT - taps) / LIMIT * 100))}%`}><span>Năng lượng Buddy</span><span className="buddy-energy-track"><i style={{ width: `${(LIMIT - taps) / LIMIT * 100}%` }} /></span></div>
    <p className="buddy-play-hint">{resting ? "Nghỉ một chút là mình khỏe lại." : "Bạn có thể bấm mình, nhưng nhẹ tay nha."}</p>
  </div>;
}
