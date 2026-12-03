import { useEffect, useRef, useState } from "react";

const BUBBLES = [
  { left: "8%", size: 5, duration: "4.8s", delay: "-1.2s" },
  { left: "19%", size: 8, duration: "6.4s", delay: "-4s" },
  { left: "34%", size: 4, duration: "5.2s", delay: "-2.8s" },
  { left: "47%", size: 6, duration: "7s", delay: "-.6s" },
  { left: "62%", size: 4, duration: "5.8s", delay: "-4.5s" },
  { left: "76%", size: 9, duration: "7.6s", delay: "-3.4s" },
  { left: "88%", size: 5, duration: "5.5s", delay: "-1.9s" },
];

/** Decorative upper-estimate water level. No new score calculation or random data. */
export default function ForecastWater({ level }) {
  const root = useRef(null);
  const [entered, setEntered] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) { setEntered(true); setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setEntered(true);
    }, { threshold: 0.05 });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={root} className="forecast-water" aria-hidden="true" data-entered={entered} data-visible={visible} style={{ "--forecast-water-level": `${level}%` }}>
    {level > 0 && <div className="forecast-water-fill">
      <svg className="forecast-water-wave wave-back" viewBox="0 0 1200 24" preserveAspectRatio="none"><path d="M0 12Q75 4 150 12T300 12T450 12T600 12T750 12T900 12T1050 12T1200 12V24H0Z" /></svg>
      <svg className="forecast-water-wave wave-front" viewBox="0 0 1200 24" preserveAspectRatio="none"><path d="M0 12Q75 6 150 12T300 12T450 12T600 12T750 12T900 12T1050 12T1200 12V24H0Z" /></svg>
      <div className="forecast-water-bubbles">{BUBBLES.map((bubble, index) => <i key={index} style={{ left: bubble.left, width: bubble.size, height: bubble.size, animationDuration: bubble.duration, animationDelay: bubble.delay }} />)}</div>
      <span className="forecast-water-sheen" />
    </div>}
  </div>;
}
