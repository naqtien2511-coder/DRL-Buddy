/** Original Buddy stationery drawings. No emoji, stock assets or icon package. */
export default function DashboardStickerIcon({kind}){
 return <svg className="dashboard-sticker" data-buddy-sticker={kind} viewBox="0 0 52 52" fill="none" aria-hidden="true" focusable="false" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="26" cy="47" rx="20" ry="2.2" fill="#335E70" opacity=".1"/>
  {kind==='warehouse'?<>
   <path d="M7 24L15 18H37L45 24L42 44H10Z" fill="#A8DFD5" stroke="#366475" strokeWidth="1.7"/>
   <path d="M13 25L10 10L22 7L26 25" fill="#FFF0CD" stroke="#366475" strokeWidth="1.6"/>
   <path d="M24 25V7L39 9L37 28" fill="#DAEDFF" stroke="#366475" strokeWidth="1.6"/>
   <path d="M18 28L17 16L32 14L34 28" fill="#FFD2C6" stroke="#366475" strokeWidth="1.6"/>
   <path d="M7 25L16 31L26 26L36 31L45 25M26 27V44" stroke="#366475" strokeWidth="1.6"/>
   <path d="M14 37C18 33 20 40 24 36M30 37C34 33 36 40 40 36" stroke="#4A9D9B" strokeWidth="1.7"/>
   <path d="M14 13L19 12M28 12L34 13M21 20L27 19" stroke="#6C8994" strokeWidth="1.5"/>
  </>:kind==='joined'?<>
   <path d="M8 10L42 13L44 23C38 23 38 30 44 31L41 43L7 39L8 28C14 28 14 21 8 20Z" fill="#FFE0CB" stroke="#366475" strokeWidth="1.7"/>
   <path d="M15 16L35 18L33 36L13 34Z" fill="#FFF9EA" stroke="#BDA58F" strokeWidth="1.2"/>
   <path d="M19 24L24 30L33 20" stroke="#3F9D91" strokeWidth="3"/>
   <path d="M37 16L36 19M35 33L34 38" stroke="#BD8F78" strokeWidth="1.4" strokeDasharray="1 3"/>
   <path d="M26 42C30 36 34 41 38 38C40 37 42 34 43 34L43 40L48 39C47 44 43 46 40 44C35 48 30 45 26 42Z" fill="#86D3DD" stroke="#366475" strokeWidth="1.4"/>
  </>:kind==='verified'?<>
   <path d="M9 31C3 26 6 20 11 20C7 12 13 8 18 12C20 4 27 5 29 11C35 4 41 9 39 16C47 15 49 22 43 26C49 33 44 40 37 37L27 44L15 40Z" fill="#C1E6D9" stroke="#366475" strokeWidth="1.7"/>
   <path d="M11 29C19 23 34 23 42 29C40 39 15 43 11 29Z" fill="#91C8C4" stroke="#366475" strokeWidth="1.6"/>
   <path d="M16 16L21 25M25 12V23M35 16L30 25" stroke="#7BB5AC" strokeWidth="1.4"/>
   <circle cx="26" cy="29" r="9" fill="#FFF4D8" stroke="#A19778" strokeWidth="1.4"/>
   <path d="M22 29L25 32L31 25" stroke="#168F8B" strokeWidth="2.8"/>
   <path d="M20 24L21 23" stroke="white" strokeWidth="2.3"/>
  </>:kind==='schedule'?<>
   <path d="M9 12L39 9L43 41L12 44Z" fill="#D6EAF7" stroke="#366475" strokeWidth="1.7"/>
   <path d="M9 13L39 10L40 19L10 22Z" fill="#E5C5CB" stroke="#366475" strokeWidth="1.5"/>
   <path d="M16 8L17 16M30 6L31 14" stroke="#366475" strokeWidth="2.3"/>
   <path d="M17 27L20 26M26 26L29 25M18 33L21 32M27 32L30 31" stroke="#7799A8" strokeWidth="2.5"/>
   <path d="M14 38C19 34 21 40 26 36" stroke="#70B9C5" strokeWidth="1.5"/>
   <circle cx="39" cy="38" r="9" fill="#FFF2CB" stroke="#8E866F" strokeWidth="1.6"/>
   <path d="M39 33V38L43 40" stroke="#617A86" strokeWidth="1.8"/>
  </>:kind==='allocation'?<>
   <path d="M11 8L39 10L44 43L8 44Z" fill="#D6EAF7" stroke="#366475" strokeWidth="1.7"/>
   <path d="M16 16L34 17M16 21L27 22" stroke="#7799A8" strokeWidth="1.6"/>
   <path d="M15 36V29L21 28V36Z" fill="#86D3DD" stroke="#366475" strokeWidth="1.5"/>
   <path d="M25 36V25L31 24V36Z" fill="#A8DFD5" stroke="#366475" strokeWidth="1.5"/>
   <path d="M35 36V20L40 19L42 36Z" fill="#FFE0CB" stroke="#366475" strokeWidth="1.5"/>
   <path d="M9 40C19 36 26 43 44 38" stroke="#4A9D9B" strokeWidth="1.7"/>
   <path d="M39 5L41 10L47 12L42 14L41 19L38 15L33 13L37 10Z" fill="#FFEDBF" stroke="#A3926E" strokeWidth="1.4"/>
  </>:<>
   <path d="M8 30C3 24 7 18 12 19C8 12 15 7 20 12C22 4 30 5 32 12C39 7 45 13 41 19C48 20 48 28 43 31L27 45Z" fill="#B9E2DF" stroke="#366475" strokeWidth="1.7"/>
   <path d="M8 31C17 25 34 25 43 31L27 45Z" fill="#8BC7CF" stroke="#366475" strokeWidth="1.6"/>
   <path d="M14 17L21 27M26 12V26M37 17L31 27" stroke="#76B6B8" strokeWidth="1.4"/>
   <circle cx="26" cy="29" r="10" fill="#FFEDBF" stroke="#A3926E" strokeWidth="1.4"/>
   <path d="M26 20L28 27L34 29L28 31L26 38L24 31L18 29L24 27Z" fill="#F0BF79" stroke="#A3926E" strokeWidth="1.1"/>
   <path d="M18 21L20 19" stroke="white" strokeWidth="2.1"/>
  </>}
 </svg>;
}
