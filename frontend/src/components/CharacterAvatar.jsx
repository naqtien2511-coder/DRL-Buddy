import {useEffect,useRef} from 'react';
import useCharacterMotion from './useCharacterMotion.js';
import {characterColor as color,normalizeCharacter} from './characterCatalog.js';

/** Original inline vector art, built only from finite recipe IDs; no remote images. */
export default function CharacterAvatar({character,label,className='',animated=false,entrance='gentle'}){
 const {root,active}=useCharacterMotion(animated);
 const greeted=useRef(false);
 useEffect(()=>{
  if(!active||entrance==='jump'&&greeted.current)return;
  const node=root.current?.querySelector('.character-greeting');
  const frames=entrance==='jump'?[
   {transform:'translateY(290px) scale(.9,1.06)',offset:0},
   {transform:'translateY(-13px) scale(.97,1.03)',offset:.52},
   {transform:'translateY(5px) scale(1.035,.965)',offset:.73},
   {transform:'translateY(-3px) scale(.99,1.01)',offset:.88},
   {transform:'translateY(0) scale(1)',offset:1},
  ]:[{transform:'translateY(3px) scale(.985)'},{transform:'translateY(-1px) scale(1.012)',offset:.6},{transform:'translateY(0) scale(1)'}];
  const animation=node?.animate?.(frames,{duration:entrance==='jump'?820:300,easing:'cubic-bezier(.22,.7,.3,1)',id:'character-arrival'});
  if(animation)greeted.current=true;
  return()=>animation?.cancel();
 },[character,active,entrance]);
 const c=normalizeCharacter(character),skin=color('skin',c.skin),hair=color('hair_color',c.hair_color),shirt=color('shirt',c.shirt),whale=color('whale_color',c.whale_color);
 const eyes=(x,y,gap=22)=><g className="character-eyes" fill="#24384b" stroke="#24384b" strokeWidth="4" strokeLinecap="round">{c.eyes==='happy'?<><path d={`M${x-gap-5} ${y}q5-9 10 0M${x+gap-5} ${y}q5-9 10 0`} fill="none"/></>:c.eyes==='calm'?<><path d={`M${x-gap-5} ${y}h10M${x+gap-5} ${y}h10`}/></>:<><ellipse cx={x-gap} cy={y} rx="4" ry="6"/><ellipse cx={x+gap} cy={y} rx="4" ry="6"/><g fill="white" stroke="none"><circle cx={x-gap+1} cy={y-2} r="1.5"/><circle cx={x+gap+1} cy={y-2} r="1.5"/></g></>}</g>;
 const mouth=(x,y)=><g stroke="#6a4240" strokeWidth="3.5" strokeLinecap="round" fill="none">{c.mouth==='grin'?<><path d={`M${x-13} ${y}q13 23 26 0Z`} fill="#fff"/><path d={`M${x-11} ${y+2}h22`} strokeWidth="2"/></>:<path d={c.mouth==='soft'?`M${x-6} ${y}q6 5 12 0`:`M${x-11} ${y}q11 12 22 0`}/>}</g>;
 const glasses=(x,y,gap=22,square=false)=><g fill="#fff" fillOpacity=".14" stroke="#263e55" strokeWidth="4">{[-gap,gap].map(dx=>square?<rect key={dx} x={x+dx-14} y={y-12} width="28" height="24" rx="6"/>:<circle key={dx} cx={x+dx} cy={y} r="15"/>)}<path d={`M${x-gap+15} ${y-1}q${gap-15} -5 ${gap*2-30} 0`} fill="none"/></g>;
 return <svg ref={root} data-character-motion={active?"on":"off"} data-character-kind={c.kind} data-character-entrance={entrance} viewBox="0 0 280 280" className={`character-avatar ${className}`} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true} xmlns="http://www.w3.org/2000/svg">
  <g className="character-backdrop"><rect width="280" height="280" rx="38" fill={color('background',c.background)}/><circle cx="216" cy="59" r="43" fill="#fff" opacity=".2"/><circle cx="44" cy="218" r="64" fill="#fff" opacity=".14"/><path d="M33 63h12m-6-6v12M235 210h12m-6-6v12" stroke={c.background==='night'?'#abdbe6':'#77bdb6'} strokeWidth="3" strokeLinecap="round"/></g>
  <g className="character-greeting">{c.kind==='human'?<g className="character-figure character-human">
   {c.hair==='bob'&&<path d="M78 130Q65 57 139 48q76 3 65 98l-4 62H80Z" fill={hair}/>}
   {c.hair==='bun'&&<circle cx="148" cy="51" r="31" fill={hair}/>}
   {/* A fixed shoulder/upper arm overlaps the torso. Only the forearm turns
       about the elbow; the shared round elbow cap cannot pull apart. */}
   <g className="character-arm-rig">
    <path className="character-upper-arm" d="M188 203Q199 197 210 209L240 230Q248 237 241 247Q233 254 225 247L192 226Q183 218 188 203Z" fill={c.outfit==='tee'?skin:shirt}/>
    {c.outfit==='tee'&&<path d="M187 204Q202 196 214 211L221 221L205 234L190 224Z" fill={shirt}/>}
    <g className="character-wave">
     <path className="character-forearm" d="M234 238Q248 229 252 210" fill="none" stroke={c.outfit==='tee'?skin:shirt} strokeWidth="22" strokeLinecap="round"/>
     <circle cx="234" cy="238" r="11" fill={c.outfit==='tee'?skin:shirt}/>
     <path className="character-hand" d="M246 211L240 196Q238 191 242 190Q245 189 247 195L250 201L247 179Q247 174 251 175L256 197L257 176Q258 172 261 176L262 198L267 182Q270 179 272 183L268 205Q267 218 255 221Z" fill={skin}/>
    </g>
   </g>
   <path className="character-torso" d="M55 292V250C55 215 80 196 110 191H170C200 196 216 215 216 250V292Z" fill={shirt}/>
   {c.outfit==='hoodie'&&<><path d="M109 191q-31 10-26 43l34-22m54-21q31 10 26 43l-34-22" fill="#fff" opacity=".18"/><path d="M115 214v28m50-28v28" stroke="#e5f6f2" strokeWidth="4" strokeLinecap="round"/><path d="M110 265h60" stroke="#162f48" opacity=".18" strokeWidth="3"/></>}
   {c.outfit==='jacket'&&<><path d="m114 191 26 24 26-24 14 89H100Z" fill="#e9f4f3"/><path d="m106 192-12 35 27-7 19 60 19-60 27 7-12-35" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="4"/></>}
   {c.outfit==='tee'&&<path d="M110 194q30 36 60 0" stroke="#fff" strokeOpacity=".45" strokeWidth="8" fill="none"/>}
   <path d="M119 168h42v30q-21 23-42 0Z" fill={skin}/><path d="M119 173h42v12q-20 12-42 0" fill="#643e37" opacity=".13"/>
   <ellipse cx="84" cy="130" rx="13" ry="18" fill={skin}/><ellipse cx="196" cy="130" rx="13" ry="18" fill={skin}/>
   <path d="M85 104q0-47 55-48t55 48v35q-2 49-55 50t-55-50Z" fill={skin}/>
   {c.hair==='sweep'&&<path d="M82 119q-13-56 31-68 47-15 77 18 17 19 9 52l-13-21q-23-6-38-27-20 29-52 26Z" fill={hair}/>}
   {c.hair==='bob'&&<path d="M82 119q-12-64 59-65 62 2 57 65l-16-26q-28 7-53-17-8 23-33 25Z" fill={hair}/>}
   {c.hair==='curls'&&<g fill={hair}>{[[88,94,21],[92,72,22],[114,60,24],[142,55,25],[170,60,23],[189,77,22],[195,101,17]].map(([x,y,r])=><circle key={x} cx={x} cy={y} r={r}/>)}</g>}
   {c.hair==='crop'&&<path d="M84 109q-5-57 57-58 61 4 55 58l-15-25q-42-9-81 4Z" fill={hair}/>}
   {c.hair==='bun'&&<path d="M83 118q-10-66 57-66 65 0 57 66l-17-25q-28 2-40-24-15 24-40 26Z" fill={hair}/>}
   <path d="m104 113 14-2m44 0 14 2" stroke={hair} strokeWidth="4" strokeLinecap="round"/>
   {eyes(140,129)}<path d="m139 133-4 14h8" stroke="#a76e58" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" fill="none"/>
   <ellipse cx="102" cy="149" rx="10" ry="5" fill="#de7d7e" opacity=".35"/><ellipse cx="178" cy="149" rx="10" ry="5" fill="#de7d7e" opacity=".35"/>{mouth(140,159)}
   {['round','square'].includes(c.accessory)&&glasses(140,130,22,c.accessory==='square')}
   {c.accessory==='headphones'&&<g fill="#3b526d" stroke="#3b526d" strokeWidth="7"><path d="M77 121v-16a63 63 0 0 1 126 0v16" fill="none"/><rect x="73" y="115" width="13" height="35" rx="6"/><rect x="194" y="115" width="13" height="35" rx="6"/></g>}
   {c.accessory==='cap'&&<><path d="M80 92q-2-48 61-48 61 0 61 48Z" fill={shirt}/><path d="M89 91h121q20 10 4 17h-62Z" fill={shirt}/><path d="M138 54v26" stroke="#fff" strokeOpacity=".25" strokeWidth="4"/></>}
   <g transform="translate(185 246)"><circle r="12" fill="#fff" opacity=".85"/><path d="m-5 1 4 4 7-9" stroke={shirt} strokeWidth="3" fill="none" strokeLinecap="round"/></g>
  </g>:<g className="character-figure character-whale">
   <ellipse cx="141" cy="238" rx="88" ry="12" fill="#17344b" opacity=".1"/>
   <path className="character-tail" d="M83 174q-43 1-48-43 26 2 38 19-4-35 24-51 13 42-1 65" fill={whale}/>
   <path d="M76 162q1-64 74-70 76-8 83 65 10 73-77 77-81 4-80-72" fill={whale}/>
   <path d="M115 202q48 19 101-14-11 40-61 41-24 2-40-27" fill="#effcfa" opacity=".83"/>
   <path className="character-fin" d="M101 181q-24 17-13 37 29 0 38-25" fill={whale} stroke="#17394f" strokeOpacity=".13" strokeWidth="3"/>
   <path className="character-spout" d="M156 91q-7-18-5-27" stroke={whale} strokeWidth="7" strokeLinecap="round"/><path d="M151 65q-18-16-25-5m28 3q11-20 24-13" stroke={whale} strokeWidth="7" strokeLinecap="round" fill="none"/>
   {eyes(173,149,20)}{mouth(173,177)}<ellipse cx="138" cy="171" rx="10" ry="5" fill="#f5a8bd" opacity=".65"/><ellipse cx="213" cy="171" rx="9" ry="5" fill="#f5a8bd" opacity=".65"/>
   {c.whale_pattern==='stars'&&<g fill="#effcf8"><path d="m112 124 3 7 8 1-6 5 2 8-7-4-6 4 1-8-6-5 8-1Z"/><path d="m108 162 2 4 5 1-4 3 1 5-4-2-4 2 1-5-4-3 5-1Z"/></g>}
   {c.whale_pattern==='freckles'&&<g fill="#fff" opacity=".65"><circle cx="110" cy="129" r="4"/><circle cx="102" cy="142" r="3"/><circle cx="121" cy="144" r="3"/></g>}
   {c.whale_accessory==='round'&&glasses(173,150,20)}
   {c.whale_accessory==='scarf'&&<><path d="M100 198q64 31 122-3l-5 17q-59 30-113 0Z" fill="#df8791"/><path d="m111 212 25 4-4 35-24-7Z" fill="#df8791"/><path d="m113 237 16 5" stroke="#f8d4c7" strokeWidth="4"/></>}
   {c.whale_accessory==='headphones'&&<g fill="#36506b" stroke="#36506b" strokeWidth="7"><path d="M119 140v-10a54 44 0 0 1 108 0v10" fill="none"/><rect x="115" y="135" width="12" height="30" rx="6"/><rect x="220" y="135" width="12" height="30" rx="6"/></g>}
   {c.whale_accessory==='sailor'&&<><path d="m133 101-5-26 64-9 5 28Z" fill="#f4fbff"/><path d="m130 99 68-8 3 12-70 8Z" fill="#456787"/><path d="M155 75v15m-6-8h12" stroke="#456787" strokeWidth="3"/></>}
  </g>}</g>
 </svg>;
}
