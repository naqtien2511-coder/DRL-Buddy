/** Buddy originals: a tide-flame and a star-chart, not the reference silhouettes. */
export default function WeeklyCartoonIcon({kind}){
 return <svg className={`weekly-cartoon weekly-cartoon-${kind}`} data-original-drawing={kind} data-design={kind==='fire'?'buddy-tide-flame-v2':'buddy-star-chart-v2'} viewBox="0 0 44 44" fill="none" aria-hidden="true" focusable="false">
  {kind==='fire'?<>
   <ellipse cx="22" cy="40" rx="15" ry="2" fill="#246777" opacity=".12"/>
   <path d="M18 37C9 34 8 25 14 19C13 23 16 24 18 20C22 14 19 8 25 3C23 12 34 14 34 24C34 30 30 35 25 37Z" fill="#FFB59C" stroke="#345F70" strokeWidth="1.7" strokeLinejoin="round"/>
   <path d="M25 9C25 14 30 17 30 21" stroke="#FFEBD3" strokeWidth="2.8" strokeLinecap="round"/>
   <path d="M31 26C28 20 23 20 19 24C15 28 15 32 11 31L6 27L7 34L3 35C8 41 14 39 17 36C25 41 34 35 31 29C29 26 26 25 23 27C21 29 23 33 27 31" fill="#73D5D7" stroke="#345F70" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
   <path d="M19 32C20 28 23 26 26 27" stroke="#DFFBF4" strokeWidth="2.2" strokeLinecap="round"/>
   <path d="M36 8L37 11L40 12L37 13L36 16L35 13L32 12L35 11Z" fill="#F8D77B" stroke="#8A7853" strokeWidth="1" strokeLinejoin="round"/>
  </>:<>
   <ellipse cx="22" cy="40" rx="16" ry="2" fill="#246777" opacity=".12"/>
   <path d="M5 12L16 9L28 13L39 9V34L28 38L16 34L5 38Z" fill="#DCF3E8" stroke="#345F70" strokeWidth="1.7" strokeLinejoin="round"/>
   <path d="M16 10V33L28 37V14Z" fill="#B3DDDC"/>
   <path d="M16 12V32M28 16V35" stroke="#6B9EAA" strokeWidth="1.1" strokeLinecap="round"/>
   <path d="M10 31C11 24 22 31 23 24C24 21 28 24 31 18" stroke="#347C99" strokeWidth="1.8" strokeDasharray="2 3.7" strokeLinecap="round"/>
   <circle cx="10" cy="31" r="2.3" fill="#70C8D6" stroke="#345F70" strokeWidth="1.1"/>
   <path d="M32 3L34.5 8.1L40 9L36 13L36.9 18.5L32 16L27.1 18.5L28 13L24 9L29.5 8.1Z" fill="#FFE39B" stroke="#8A7853" strokeWidth="1.5" strokeLinejoin="round"/>
   <path d="M31 7L32 9.5L34 10" stroke="#FFF9DE" strokeWidth="1.7" strokeLinecap="round"/>
   <path d="M6 17L9 16M33 31L36 30" stroke="#FFFDF2" strokeWidth="2" strokeLinecap="round"/>
  </>}
 </svg>;
}
