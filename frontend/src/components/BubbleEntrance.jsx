import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { createBubbleSound } from "../services/bubbleSound.js";
import "./BubbleEntrance.css";

export const BUBBLE_SESSION_KEY = "drl_buddy_bubble_entrance_v2";
function introSoundEnabled(){try{return JSON.parse(localStorage.getItem('drl_settings')||'{}').introSound!==false;}catch{return true;}}
const DURATION = 3200;
const BUBBLES = Array.from({ length: 42 }, (_, i) => ({
  left: (i * 37 + 3) % 104 - 2,
  size: 64 + (i * 67 % 220),
  delay: (i * 113 % 920) - 700,
  duration: 1550 + (i * 157 % 700),
  drift: (i * 41 % 160) - 80,
}));
function canEnter() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return JSON.parse(localStorage.getItem("drl_settings") || "{}").pageAnim !== false && !sessionStorage.getItem(BUBBLE_SESSION_KEY);
  } catch { return true; }
}

export default function BubbleEntrance({ enabled = true, home = true }) {
  const [visible, setVisible] = useState(canEnter);
  const [playing, setPlaying] = useState(false);
  const sound = useRef(null), alive = useRef(false), soundWanted = useRef(introSoundEnabled());
  const supported = !!(window.AudioContext || window.webkitAudioContext);
  const finish = useCallback(() => {
    alive.current = false;
    sound.current?.stop(); sound.current = null;
    setPlaying(false); setVisible(false);
  }, []);
  const startSound = useCallback(() => {
    if (!alive.current || !supported || !soundWanted.current) return;
    try {
      if (!sound.current) sound.current = createBubbleSound();
      sound.current?.play().then(ok => { if (alive.current) setPlaying(ok); }).catch(() => {});
    } catch { /* Sound is optional; never prevent opening the dashboard. */ }
  }, [supported]);

  useEffect(() => {
    if (!visible || !enabled || !home) { finish(); return; }
    alive.current = true;
    try { sessionStorage.setItem(BUBBLE_SESSION_KEY, "1"); } catch { /* Storage may be disabled. */ }
    const timer = setTimeout(finish, DURATION);
    const key = event => { if (event.key === "Escape") finish(); };
    const visibility = () => { if (document.hidden) finish(); };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motionChange = event => { if (event.matches) finish(); };
    document.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", motionChange);
    // Every visible entrance may play. Browser autoplay rules still apply;
    // retry inside a genuine gesture while the entrance is alive.
    const audioFrame=requestAnimationFrame(()=>{if(soundWanted.current)startSound();});
    const unlock=event=>{
      if(event.target?.closest?.('.bubble-entrance-controls') || event.key==='Escape')return;
      if(soundWanted.current)startSound();
    };
    document.addEventListener('pointerdown',unlock);
    document.addEventListener('keydown',unlock);
    const audioPreference=()=>{
      soundWanted.current=introSoundEnabled();
      if(!soundWanted.current){sound.current?.stop();sound.current=null;setPlaying(false);}
      else startSound();
    };
    window.addEventListener("settings:changed",audioPreference);window.addEventListener("storage",audioPreference);
    return () => {
      clearTimeout(timer);cancelAnimationFrame(audioFrame);document.removeEventListener('pointerdown',unlock);document.removeEventListener('keydown',unlock);window.removeEventListener("settings:changed",audioPreference);window.removeEventListener("storage",audioPreference); alive.current = false;
      sound.current?.stop(); sound.current = null;
      document.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", motionChange);
    };
  }, [visible, enabled, home, finish, startSound]);

  if (!visible || !enabled || !home) return null;
  return <div className="bubble-entrance" data-testid="bubble-entrance">
    <div className="bubble-entrance-art" aria-hidden="true">
      <div className="bubble-entrance-wash" />
      {BUBBLES.map((b, i) => <span key={i} className="entrance-bubble" style={{ "--bubble-left": `${b.left}%`, "--bubble-size": `${b.size}px`, "--bubble-delay": `${b.delay}ms`, "--bubble-duration": `${b.duration}ms`, "--bubble-drift": `${b.drift}px` }}><i /><b /></span>)}
    </div>
    <div className="bubble-entrance-controls" role="group" aria-label="Hiệu ứng chào mừng">
      {supported && <button type="button" onClick={() => {
        if (playing) { soundWanted.current=false; sound.current?.stop(); sound.current = null; setPlaying(false); }
        else { soundWanted.current=true; startSound(); }
      }} aria-label={playing ? "Tắt tiếng bong bóng" : "Bật tiếng bong bóng"} aria-pressed={playing}>{playing ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>{playing ? "Tắt tiếng" : "Bật tiếng bong bóng"}</span></button>}
      <button type="button" onClick={finish} aria-label="Bỏ qua hiệu ứng bong bóng">Bỏ qua <X size={15} /></button>
    </div>
  </div>;
}
