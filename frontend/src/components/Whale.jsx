import { useId } from "react";

/** A friendly, locally drawn whale. Shared artwork, unique SVG paint IDs. */
export default function Whale({ className = "hero-whale", mood = "happy" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 240 180" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2=".25" y2="1">
          <stop offset="0" stopColor="#9beaff" /><stop offset="1" stopColor="#25b4e4" />
        </linearGradient>
        <linearGradient id={`tail-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#71ddf6" /><stop offset="1" stopColor="#1599c6" />
        </linearGradient>
      </defs>
      <ellipse cx="135" cy="163" rx="67" ry="6" fill="#034b7229" />
      <g className="buddy-spout" fill="none" stroke="#c8f7ff" strokeWidth="5" strokeLinecap="round">
        <path d="M135 45V29q0-13-12-13" /><path d="M135 40V25q1-14 13-14" />
      </g>
      <circle cx="117" cy="15" r="3.5" fill="#c8f7ff" /><circle cx="154" cy="10" r="3" fill="#e4fbff" />
      <path className="buddy-tail" d="M77 113C46 107 23 89 20 68c17-3 30 4 39 17-6-17-1-33 13-42 15 18 16 39 5 60Z" fill={`url(#tail-${id})`} stroke="#149ec7" strokeWidth="2" strokeLinejoin="round" />
      <path d="M67 99c0-32 28-54 66-54 42 0 74 28 73 62-1 32-31 52-72 52-40 0-67-24-67-60Z" fill={`url(#body-${id})`} stroke="#31b2d9" strokeWidth="2" />
      <path d="M76 121c16 13 41 19 65 18 26-1 49-10 63-24-6 27-34 44-70 44-28 0-49-13-58-38Z" fill="#e2f9ff" />
      <path className="buddy-fin" d="M196 105c9-18 21-30 29-25 7 7-5 25-22 32" fill="#38bde7" stroke="#149ec7" strokeWidth="2" strokeLinecap="round" />
      <path d="M110 120c-19 8-27 22-17 30 11 9 28-4 32-23" fill="#29b3e0" stroke="#149ec7" strokeWidth="2" strokeLinecap="round" />
      <path d="M89 76c7-12 20-18 34-18" fill="none" stroke="#c9f7ff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
      {mood === "sleepy" ? <g fill="none" stroke="#074564" strokeWidth="3.5" strokeLinecap="round"><path d="M139 97q6 6 12-1" /><path d="M175 94q6 6 12-1" /></g> : mood === "tired" ? <g fill="none" stroke="#074564" strokeWidth="3.5" strokeLinecap="round"><path d="M139 96h12" /><path d="M175 93h12" /></g> : <g className="buddy-eyes">
        <ellipse cx="145" cy="95" rx="5.5" ry="7" fill="#074564" /><ellipse cx="181" cy="92" rx="5.5" ry="7" fill="#074564" />
        <circle cx="147" cy="92.5" r="2" fill="white" /><circle cx="183" cy="89.5" r="2" fill="white" />
      </g>}
      <ellipse cx="135" cy="109" rx="8" ry="4" fill="#f9b7cc" opacity=".8" /><ellipse cx="193" cy="106" rx="7" ry="4" fill="#f9b7cc" opacity=".8" />
      {mood === "sleepy" ? <ellipse cx="165" cy="119" rx="4" ry="5" fill="#075372" /> : <path d={mood === "tired" ? "M154 119q10-3 20-1" : "M151 116q15 14 28-3"} fill="none" stroke="#075372" strokeWidth="3.5" strokeLinecap="round" />}
      <path d="M40 130l2-7 2 7 7 2-7 2-2 7-2-7-7-2Z" fill="#c8f7ff" opacity=".7" />
      <circle cx="215" cy="45" r="4" fill="#bae6fd" opacity=".7" />
    </svg>
  );
}
