/** Original inline drawings for Weekly Pulse; no emoji, font or icon package. */
export default function WeeklyCartoonIcon({kind}){
 return <svg className={`weekly-cartoon weekly-cartoon-${kind}`} data-original-drawing={kind} viewBox="0 0 40 44" fill="none" aria-hidden="true" focusable="false">
  {kind==='fire'?<>
   <ellipse cx="20" cy="40" rx="12" ry="2.3" fill="#9A6A3A" opacity=".12"/>
   <path d="M21 3C23 11 30 12 28 21C31 20 32 16 32 14C39 24 35 38 22 39C8 41 3 30 8 21C9 25 11 25 12 23C10 16 17 12 21 3Z" fill="#FFC681" stroke="#9C613F" strokeWidth="1.65" strokeLinejoin="round"/>
   <path d="M21 18C20 24 15 24 15 29C15 34 19 37 24 35C28 33 27 29 25 26C25 29 22 28 23 25C23 22 22 20 21 18Z" fill="#FFE7A4"/>
   <path d="M19 8C19 12 15 15 14 18" stroke="#FFF0C6" strokeWidth="2.4" strokeLinecap="round"/>
   <ellipse cx="14.3" cy="29.3" rx="2.6" ry="1.7" fill="#F29A85" opacity=".8"/><ellipse cx="27.7" cy="29.3" rx="2.6" ry="1.7" fill="#F29A85" opacity=".8"/>
   <path d="M16 25.7V27.2M26 25.7V27.2M19 30C20.2 31.5 22 31.5 23.2 30" stroke="#875340" strokeWidth="1.6" strokeLinecap="round"/>
   <path d="M31 6L31.5 8M35 10L36.5 9" stroke="#DDA761" strokeWidth="1.3" strokeLinecap="round"/>
  </>:<>
   <ellipse cx="20" cy="40" rx="13" ry="2.3" fill="#8E7854" opacity=".12"/>
   <path d="M12 33L9 39M27 33L30 39" stroke="#8B735A" strokeWidth="2.3" strokeLinecap="round"/>
   <path d="M35 21C35 31 29 37 20 37C11 37 5 31 5 21C5 12 11 6 20 6C29 6 35 12 35 21Z" fill="#FFF4CC" stroke="#9A8061" strokeWidth="1.65"/>
   <circle cx="20" cy="21" r="10.7" fill="#F8C6AC" stroke="#B37F65" strokeWidth="1.2"/>
   <circle cx="20" cy="21" r="5.7" fill="#FFEFBB" stroke="#B37F65" strokeWidth="1.2"/>
   <path d="M20 21L31 8" stroke="#6D8F83" strokeWidth="2" strokeLinecap="round"/>
   <path d="M28 10L28.5 4L32 5L36 5.5L32 10.5L28 10Z" fill="#B6D8C7" stroke="#6D8F83" strokeWidth="1.2" strokeLinejoin="round"/>
   <path d="M11 23.5L11.5 24M28.5 23.5L29 24M17 29C18.5 30.5 21 30.5 22.5 29" stroke="#9A705D" strokeWidth="1.4" strokeLinecap="round"/>
   <path d="M8.5 15C10 11.5 12 10.5 14 10" stroke="white" strokeOpacity=".8" strokeWidth="2.2" strokeLinecap="round"/>
  </>}
 </svg>;
}
