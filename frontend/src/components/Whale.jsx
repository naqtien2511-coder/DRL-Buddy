import { useId } from "react";

/** A friendly, locally drawn whale. Shared artwork, unique SVG paint IDs. */
export default function Whale({ className = "hero-whale", mood = "happy", role = "dashboard" }) {
  const id = useId().replace(/:/g, "");
  const skins = {
    dashboard: ['#9beaff', '#25b4e4'], warehouse: ['#a5f3cf', '#26b995'],
    crawler: ['#97dcff', '#408ede'], ingest: ['#ddbdff', '#9b73df'],
    schedule: ['#ffd8a3', '#eeaa54'], pathway: ['#c9eda3', '#79ba63'],
    criteria: ['#c7d2fe', '#818cf8'], ml: ['#bbc5ff', '#7487e1'],
    settings: ['#9ce7dd', '#3bb4aa'], account: ['#ffc9de', '#de8cb6'],
  };
  const [light, shade] = skins[role] || skins.dashboard;
  return (
    <svg viewBox="0 0 240 180" className={`${className} whale-role-${role}`} data-whale-role={role} aria-hidden="true">
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2=".25" y2="1">
          <stop offset="0" stopColor={light} /><stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={`tail-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} /><stop offset="1" stopColor={shade} />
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
      <path className="buddy-fin" d="M196 105c9-18 21-30 29-25 7 7-5 25-22 32" fill={shade} stroke="#149ec7" strokeWidth="2" strokeLinecap="round" />
      <path d="M110 120c-19 8-27 22-17 30 11 9 28-4 32-23" fill={shade} stroke="#149ec7" strokeWidth="2" strokeLinecap="round" />
      <path d="M89 76c7-12 20-18 34-18" fill="none" stroke="#c9f7ff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
      {mood === "sleepy" ? <g fill="none" stroke="#074564" strokeWidth="3.5" strokeLinecap="round"><path d="M139 97q6 6 12-1" /><path d="M175 94q6 6 12-1" /></g> : mood === "tired" ? <g fill="none" stroke="#074564" strokeWidth="3.5" strokeLinecap="round"><path d="M139 96h12" /><path d="M175 93h12" /></g> : <g className="buddy-eyes">
        <ellipse cx="145" cy="95" rx="5.5" ry="7" fill="#074564" /><ellipse cx="181" cy="92" rx="5.5" ry="7" fill="#074564" />
        <circle cx="147" cy="92.5" r="2" fill="white" /><circle cx="183" cy="89.5" r="2" fill="white" />
      </g>}
      <ellipse cx="135" cy="109" rx="8" ry="4" fill="#f9b7cc" opacity=".8" /><ellipse cx="193" cy="106" rx="7" ry="4" fill="#f9b7cc" opacity=".8" />
      {mood === "sleepy" ? <ellipse cx="165" cy="119" rx="4" ry="5" fill="#075372" /> : <path d={mood === "tired" ? "M154 119q10-3 20-1" : "M151 116q15 14 28-3"} fill="none" stroke="#075372" strokeWidth="3.5" strokeLinecap="round" />}
      <WhaleOutfit role={role} />
      <path d="M40 130l2-7 2 7 7 2-7 2-2 7-2-7-7-2Z" fill="#c8f7ff" opacity=".7" />
      <circle cx="215" cy="45" r="4" fill="#bae6fd" opacity=".7" />
    </svg>
  );
}


/** Original role costumes, drawn in the character's own SVG coordinates. */
function WhaleOutfit({ role }) {
  const glasses = (color, square = false) => <g fill="#ffffff18" stroke={color} strokeWidth="3.5">
    {square ? <><rect x="132" y="84" width="25" height="23" rx="4" /><rect x="169" y="81" width="25" height="23" rx="4" /></> : <><circle cx="145" cy="95" r="14" /><circle cx="181" cy="92" r="14" /></>}
    <path d="m159 93 8-1m-38-1-10-5m78 2 7-5" fill="none" />
  </g>;
  switch (role) {
    case 'warehouse': return <g className="whale-costume">
      <path d="M105 63q5-34 41-34t40 32" fill="#e8ad3b" stroke="#96611d" strokeWidth="2" />
      <path d="M101 61q44-13 89-1l13 6q-42 7-102 2Z" fill="#ffd36f" stroke="#96611d" strokeWidth="2" />
      <rect x="133" y="37" width="25" height="16" rx="4" fill="#fff4cc" /><path d="M139 43h13m-10 5h7" stroke="#96611d" strokeWidth="2" />
      <path d="m94 104 30 32" stroke="#95703d" strokeWidth="9" /><rect x="118" y="126" width="33" height="25" rx="6" fill="#efbf77" stroke="#95703d" strokeWidth="2" /><path d="M132 128v9h8v-9" fill="#fff2cf" />
    </g>;
    case 'crawler': return <g className="whale-costume">
      <path d="M112 94V77q0-37 43-37t43 37v10" fill="none" stroke="#294d78" strokeWidth="9" />
      <rect x="104" y="81" width="15" height="28" rx="7" fill="#426da5" stroke="#1e4566" strokeWidth="2" /><rect x="194" y="76" width="15" height="28" rx="7" fill="#426da5" stroke="#1e4566" strokeWidth="2" />
      <path d="M202 103q0 22-25 22" fill="none" stroke="#294d78" strokeWidth="3" /><rect x="169" y="121" width="13" height="7" rx="3" fill="#294d78" />
      <path className="whale-antenna" d="m119 43-9-15" stroke="#294d78" strokeWidth="3" /><circle cx="108" cy="25" r="5" fill="#ffe08a" />
    </g>;
    case 'ingest': return <g className="whale-costume">
      <path d="M105 65q9-33 41-32 34 0 43 29" fill="#8b5fc4" stroke="#654293" strokeWidth="2" /><path d="M143 34v23m-38 8h96" stroke="#d5bbf4" strokeWidth="6" strokeLinecap="round" />
      {glasses('#593a7f', true)}
      <rect x="126" y="128" width="51" height="24" rx="5" fill="#71539d" /><path d="m140 135-5 5 5 5m21-10 5 5-5 5m-10-12-4 14" fill="none" stroke="#f5e7ff" strokeWidth="2" />
    </g>;
    case 'schedule': return <g className="whale-costume">
      <path d="M100 68q0-31 41-33 38-2 46 25" fill="#f5b77a" stroke="#b96d38" strokeWidth="2" /><path d="M101 66q47-9 89-4" stroke="#fff0ce" strokeWidth="10" strokeLinecap="round" /><circle cx="138" cy="29" r="9" fill="#fff0ce" />
      <path d="M104 119q35 21 79 3l-1 14q-39 12-75-4Z" fill="#df795b" /><path d="m122 132-4 25 15-3 6-19" fill="#e58c65" stroke="#bd6550" strokeWidth="1.5" />
      <circle cx="191" cy="131" r="13" fill="#fff8e6" stroke="#ae6c36" strokeWidth="2" /><path d="M191 123v9l5 3" stroke="#ae6c36" strokeWidth="2" fill="none" />
    </g>;
    case 'pathway': return <g className="whale-costume">
      <path d="M101 61q2-32 41-33t44 31" fill="#c2ac77" stroke="#7a7043" strokeWidth="2" /><path d="M92 64q58-21 104-5l11 10q-49 11-115 3Z" fill="#e5d19d" stroke="#7a7043" strokeWidth="2" /><path d="M109 53q34-10 68-3" fill="none" stroke="#817445" strokeWidth="6" />
      <path d="m111 119 18 16-8 15-17-23m22 7 24-11" fill="#dc8e54" stroke="#a8673c" strokeWidth="2" /><circle cx="167" cy="135" r="12" fill="#fff2be" stroke="#8e713c" strokeWidth="2" /><path d="m167 125 4 10-4 8-4-8Z" fill="#d37c50" />
    </g>;
    case 'criteria': return <g className="whale-costume">
      <path d="M115 47v18q31 15 62-3V44" fill="#5d536b" /><path d="m93 43 51-23 57 18-51 23Z" fill="#71647e" stroke="#4d4358" strokeWidth="2" /><path d="m190 41 4 30" stroke="#b8b4ff" strokeWidth="3" /><path d="M190 68h8l2 14h-12Z" fill="#b8b4ff" />
      {glasses('#494078')}
      <path d="M119 135q14-6 29 3 15-9 28-3v19q-13-5-28 3-15-8-29-3Z" fill="#ecebff" stroke="#6962a8" strokeWidth="2" /><path d="M148 139v17" stroke="#6962a8" strokeWidth="1.5" />
    </g>;
    case 'ml': return <g className="whale-costume">
      {glasses('#36496f', true)}
      <path d="M99 119q16 12 30 13l15 26q-29-1-42-20Zm80 7-16 31q24-4 34-21Z" fill="#f4f7ff" stroke="#b7c4db" strokeWidth="2" /><path d="m137 136 10 19 10-20" fill="#647bc2" />
      <g className="whale-flask"><path d="M198 112v12l-10 18q-2 7 7 7h18q8 0 5-7l-10-18v-12" fill="#e0f8ff" stroke="#456086" strokeWidth="2" /><path d="m192 138 22 1 3 5q1 3-4 3h-17q-6 0-4-4Z" fill="#b48ce8" /><path d="M195 112h16" stroke="#456086" strokeWidth="3" strokeLinecap="round" /><circle cx="203" cy="135" r="2" fill="#8f67c7" /></g>
    </g>;
    case 'settings': return <g className="whale-costume">
      <path d="M107 61q3-32 39-32t39 31" fill="#4f8690" stroke="#325c67" strokeWidth="2" /><path d="M100 64h96" stroke="#8fc9c9" strokeWidth="9" strokeLinecap="round" /><rect x="136" y="34" width="22" height="20" rx="6" fill="#f5ce6a" stroke="#325c67" strokeWidth="2" /><circle cx="147" cy="44" r="5" fill="#fff4c1" />
      <path d="M108 128q38 13 71 0v26q-34 9-63-6Z" fill="#4f8690" /><rect x="133" y="137" width="22" height="13" rx="3" fill="#8fc9c9" />
      <g className="whale-tool" transform="rotate(22 208 127)"><path d="M204 113v35q4 5 8 0v-35" fill="#b8cfdd" stroke="#3d6273" strokeWidth="2" /><path d="M204 115q-12-7-4-18l5 9h7l4-9q8 11-4 18" fill="#b8cfdd" stroke="#3d6273" strokeWidth="2" strokeLinejoin="round" /></g>
    </g>;
    case 'account': return <g className="whale-costume">
      <path d="m131 65-13-14q-3-8 6-8l21 13 21-15q8-2 7 7l-12 18Z" fill="#b87bb7" stroke="#815387" strokeWidth="2" /><circle cx="146" cy="59" r="7" fill="#edc1e8" />
      <path d="M126 127q20 11 40 0v16q-20 9-40 0Z" fill="#b87bb7" /><circle cx="147" cy="138" r="8" fill="#ffe6b5" /><path d="m147 132 2 4 4 1-3 3v4l-4-2-4 2 1-4-3-3 5-1Z" fill="#c99544" />
    </g>;
    default: return null;
  }
}
