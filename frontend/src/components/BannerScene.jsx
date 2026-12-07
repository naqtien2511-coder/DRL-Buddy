import InteractiveWhale from './InteractiveWhale.jsx';

// Original vector vignettes: one shared character, a different job in each room.
// All artwork is local, decorative and independent of real user data.
export const BANNER_THEMES = {
  warehouse: { label: 'GÓC KHÁM PHÁ', light: '#e4f5ed', dark: '#12342d', ink: '#16765b', bright: '#6ee7b7', soft: '#bee8d4', border: '#b5dfca' },
  crawler: { label: 'TRẠM DÒ TÍN HIỆU', light: '#e1f2fb', dark: '#142e43', ink: '#156e9e', bright: '#7dd3fc', soft: '#b5dff2', border: '#b1d8eb' },
  ingest: { label: 'XƯỞNG XỬ LÝ NỘI DUNG', light: '#f0eafb', dark: '#2b2344', ink: '#7951ac', bright: '#d8b4fe', soft: '#dbc9ef', border: '#d9c8ec' },
  schedule: { label: 'MỘT TUẦN CÓ NHỊP ĐIỆU', light: '#fff0df', dark: '#3a2b20', ink: '#b86a25', bright: '#fdba74', soft: '#f6d5ae', border: '#f1cda5' },
  journey: {label:'CHÀO MỘT HÀNH TRÌNH MỚI',light:'#e4f6f2',dark:'#153834',ink:'#087f78',bright:'#5eead4',soft:'#b9e8de',border:'#a7d9cc'},
  pathway: { label: 'HÀNH TRÌNH CỦA BẠN', light: '#e7f4df', dark: '#283720', ink: '#557f30', bright: '#bef264', soft: '#cce3b7', border: '#c3dbae' },
  criteria: { label: 'THƯ VIỆN RÈN LUYỆN', light: '#eef2ff', dark: '#1e1b4b', ink: '#5b50b5', bright: '#a5b4fc', soft: '#d9ddfb', border: '#c7d2fe' },
  ml: { label: 'PHÒNG THÍ NGHIỆM DỮ LIỆU', light: '#f9edf4', dark: '#352436', ink: '#9d174d', bright: '#f9a8d4', soft: '#f2cee1', border: '#e8c6d9' },
  settings: { label: 'BUỒNG LÁI CỦA BUDDY', light: '#e3f3f2', dark: '#193536', ink: '#247d7c', bright: '#99f6e4', soft: '#bfe3de', border: '#b4dcd6' },
  account: { label: 'GÓC RIÊNG CỦA BẠN', light: '#e6f3fa', dark: '#163044', ink: '#075985', bright: '#7dd3fc', soft: '#c7e8f5', border: '#bdddea' },
};

function Paper({ x = 40, y = 28, w = 128, h = 122, children }) {
  return <g><rect x={x + 4} y={y + 6} width={w} height={h} rx="13" fill="currentColor" opacity=".10" /><rect x={x} y={y} width={w} height={h} rx="13" fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2" />{children}</g>;
}
function Lines({ x = 57, y = 72 }) {
  return <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".4"><path d={`M${x} ${y}h65M${x} ${y + 13}h48M${x} ${y + 26}h58`} /></g>;
}
function Art({ kind }) {
  switch (kind) {
    case 'crawler': return <>
      <circle cx="99" cy="86" r="65" fill="var(--banner-soft)" opacity=".7" />
      <g fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".35"><circle cx="99" cy="86" r="49" /><circle cx="99" cy="86" r="32" /><circle cx="99" cy="86" r="16" /><path d="M34 86h130M99 21v130" /></g>
      <path className="banner-signal" d="M99 86V24a62 62 0 0 1 53 31Z" fill="currentColor" opacity=".16" />
      <path d="m99 86 40-40" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <g fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2"><circle cx="139" cy="46" r="6" /><circle cx="68" cy="104" r="5" /><circle cx="119" cy="119" r="4" /></g>
      <path d="M63 159h73m-36-8v8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <rect x="158" y="27" width="58" height="28" rx="9" fill="var(--banner-paper)" stroke="currentColor" strokeWidth="1.5" /><path d="m169 42 7 5 10-12m9 5h10" fill="none" stroke="currentColor" strokeWidth="2" />
    </>;
    case 'warehouse': return <>
      <g transform="rotate(-9 100 90)"><Paper x={45} y={31} w={105} h={110} /><path d="M61 51h72" stroke="currentColor" strokeWidth="5" opacity=".3" /></g>
      <g transform="rotate(6 120 90)"><Paper x={72} y={42} w={103} h={105} /><rect x="85" y="57" width="76" height="29" rx="6" fill="var(--banner-soft)" /><path d="m95 72 6 6 12-13m9 8h28" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><Lines x={88} y={101} /></g>
      <path d="M31 119h32l9 9h104v36H31Z" fill="var(--banner-soft)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><rect x="86" y="141" width="31" height="9" rx="4" fill="var(--banner-paper)" />
    </>;
    case 'ingest': return <>
      <Paper x={35} y={27} w={91} h={119} /><path d="m53 48-7 7 7 7m53-14 7 7-7 7m-26-17-9 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /><Lines x={50} y={84} />
      <path d="M136 80h33m-9-8 9 8-9 8" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="147" y="110" width="60" height="40" rx="10" fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2" /><path d="m159 129 7 7 12-14m7 6h11m-11 9h8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m147 29 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="currentColor" opacity=".5" />
    </>;
    case 'schedule': return <>
      <Paper x={32} y={34} w={137} h={116} /><path d="M33 65h135" stroke="currentColor" strokeWidth="2" /><path d="M61 24v21m78-21v21" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      {[0,1,2].flatMap(row => [0,1,2,3].map(col => <rect key={`${row}-${col}`} x={48+col*28} y={78+row*22} width="16" height="12" rx="3" fill={(row+col)%3===0?'currentColor':'var(--banner-soft)'} opacity={(row+col)%3===0?'.75':'1'} />))}
      <circle cx="176" cy="137" r="29" fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2.5" /><path d="M176 119v18l12 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><circle cx="176" cy="137" r="3" fill="currentColor" />
    </>;
    case 'pathway': return <>
      <path d="M21 148q18-23 55-15t61-22 55 1 42 28" fill="none" stroke="var(--banner-soft)" strokeWidth="33" strokeLinecap="round" />
      <path d="M27 148c63 16 132 19 123-26S65 97 75 66s67-35 100-27" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 7" strokeLinecap="round" />
      <g fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2.5"><circle cx="28" cy="148" r="9" /><circle cx="92" cy="106" r="9" /><circle cx="148" cy="126" r="9" /></g>
      <path d="M174 19v48m1-47 31 8-31 13" fill="var(--banner-soft)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /><path d="m43 45 14-22 14 22m-22-10h16" fill="none" stroke="currentColor" strokeWidth="2" opacity=".45" />
    </>;
    case 'criteria': return <>
      <path d="M31 45q38-14 73 7 35-21 73-7v102q-37-14-73 6-36-20-73-6Z" fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M104 53v98" stroke="currentColor" strokeWidth="2" /><g stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".4"><path d="m45 69 43 6m-43 10 43 6m-43 10 29 4m44-30 43-6m-43 22 43-6m-43 22 29-4" /></g>
      <path d="M143 39v30l8-6 8 6V39" fill="var(--banner-soft)" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="171" cy="137" r="26" fill="var(--banner-soft)" stroke="currentColor" strokeWidth="2" /><path d="m159 137 8 8 16-18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>;
    case 'ml': return <>
      <Paper x={30} y={28} w={144} h={113} />
      <g stroke="currentColor" opacity=".15"><path d="M47 55h111M47 78h111M47 101h111M70 44v80m29-80v80m29-80v80" /></g>
      <path d="M47 45v79h112" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m53 109 24-23 25 6 24-32 27 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2">{[[53,109],[77,86],[102,92],[126,60],[153,67]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" />)}</g>
      <path d="M57 151h95m-63-10v10m34-10v10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /><rect x="162" y="22" width="43" height="35" rx="8" fill="var(--banner-soft)" stroke="currentColor" strokeWidth="2" /><path d="M173 34h20m-20 9h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </>;
    case 'settings': return <>
      <Paper x={36} y={32} w={139} h={118} />
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".35"><path d="M60 58v66M105 58v66M150 58v66" /></g>
      <g fill="var(--banner-soft)" stroke="currentColor" strokeWidth="2"><rect x="49" y="68" width="22" height="16" rx="5" /><rect x="94" y="104" width="22" height="16" rx="5" /><rect x="139" y="80" width="22" height="16" rx="5" /></g>
      <circle cx="181" cy="47" r="24" fill="var(--banner-paper)" stroke="currentColor" strokeWidth="2" /><path d="m169 47 8 8 15-17" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M58 163h96" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".3" />
    </>;
    case 'account': return <>
      <path d="M102 16v27" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <Paper x={37} y={39} w={136} h={115} /><rect x="85" y="46" width="34" height="7" rx="3.5" fill="var(--banner-soft)" />
      <circle cx="78" cy="87" r="21" fill="var(--banner-soft)" /><circle cx="78" cy="80" r="7" fill="currentColor" opacity=".65" /><path d="M64 101q0-16 14-16t14 16" fill="currentColor" opacity=".65" />
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".4"><path d="M112 80h43m-43 13h30M55 123h97m-97 13h66" /></g>
      <path d="m177 111 23 8v18q-2 18-23 26-21-8-23-26v-18Z" fill="var(--banner-soft)" stroke="currentColor" strokeWidth="2" /><path d="m166 135 8 8 15-17" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>;
    default: return null;
  }
}
export default function BannerScene({ kind }) {
  return <div className={`banner-scene scene-${kind}`} data-banner-scene={kind}>
    <svg className="banner-scene-art" viewBox="0 0 320 180" aria-hidden="true">
      <ellipse cx="163" cy="164" rx="139" ry="9" fill="currentColor" opacity=".07" />
      <circle cx="239" cy="74" r="71" fill="var(--banner-soft)" opacity=".48" />
      <circle cx="22" cy="24" r="5" fill="currentColor" opacity=".16" />
      <path d="m282 23 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="currentColor" opacity=".35" />
      <g className="banner-scene-props"><Art kind={kind} /></g>
    </svg>
    <div className="banner-scene-buddy"><InteractiveWhale compact mini role={kind} /></div>
  </div>;
}
