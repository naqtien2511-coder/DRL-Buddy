/** Original Buddy stationery set. Inline geometry; no emoji or stock assets. */
export default function WorkspaceStickerIcon({kind='papers'}) {
 const ink={stroke:'currentColor',strokeWidth:1.7},paper='var(--sticker-paper,#fff9e9)',wash='var(--sticker-wash,#bde8e0)',accent='var(--sticker-accent,#79c8c1)';
 return <svg className="workspace-sticker" data-workspace-sticker={kind} viewBox="0 0 52 52" fill="none" aria-hidden="true" focusable="false" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="26" cy="47" rx="19" ry="2" fill="currentColor" opacity=".08"/>
  {kind==='warehouse'?<>
   <path d="M7 24L17 18H36L45 25L41 44H11Z" fill={wash} {...ink}/><path d="M13 26L11 10L25 7L28 29M25 26L27 11L40 14L37 31" fill={paper} {...ink}/><path d="M17 15L22 14M30 17L36 18M18 20L24 19" {...ink}/><path d="M7 25L17 32L26 27L36 33L45 25M26 28V44" {...ink}/><path d="M14 38C18 34 20 40 24 37M30 38C34 34 36 40 40 37" stroke="currentColor" opacity=".6" strokeWidth="1.5"/>
  </>:kind==='crawler'?<>
   <path d="M10 39L18 29L28 37L30 44H8Z" fill={wash} {...ink}/><path d="M12 17C20 14 29 19 33 27C22 37 11 29 12 17Z" fill={paper} {...ink}/><path d="M23 24L36 12M35 7C41 8 45 12 46 18M33 12C37 13 40 16 41 20" {...ink}/><circle cx="33" cy="15" r="3" fill={accent} {...ink}/><path d="M9 42C18 38 24 44 31 41M38 30L45 32L43 43L34 41Z" fill={wash} {...ink}/><path d="M38 35L41 36M37 38L40 39" {...ink}/>
  </>:kind==='ingest'?<>
   <path d="M12 9L35 11L39 43L9 41Z" fill={wash} {...ink}/><path d="M17 8L30 9L31 15L16 14Z" fill={paper} {...ink}/><path d="M16 22L30 23M15 28L27 29M15 34L23 35" {...ink}/><path d="M29 36L31 28L42 17L47 22L36 34Z" fill={paper} {...ink}/><path d="M38 21L43 26M30 33L34 35" {...ink}/><path d="M7 17L4 20M42 8V12M40 10H44" {...ink}/>
  </>:kind==='schedule'?<>
   <path d="M9 12L39 9L43 41L12 44Z" fill={paper} {...ink}/><path d="M9 13L39 10L40 19L10 22Z" fill={wash} {...ink}/><path d="M16 8L17 16M30 6L31 14M17 27L20 26M26 26L29 25M18 33L21 32" {...ink}/><circle cx="38" cy="37" r="10" fill={wash} {...ink}/><path d="M38 32V37L43 39" {...ink}/>
  </>:(kind==='pathway'||kind==='journey')?<>
   <path d="M6 15L18 10L31 14L43 9L47 39L34 44L20 39L9 44Z" fill={paper} {...ink}/><path d="M18 11L20 39M31 14L34 43" {...ink} opacity=".5"/><path d="M13 34C17 21 29 39 34 23" stroke="currentColor" strokeWidth="2" strokeDasharray="2 4"/><path d="M35 15L37 20L43 21L39 25V30L34 27L29 30L30 24L26 20L32 19Z" fill={wash} {...ink}/><circle cx="13" cy="34" r="2.5" fill={accent}/>
  </>:kind==='criteria'?<>
   <path d="M8 12C16 8 22 10 27 14C33 10 40 10 46 13L43 41C36 38 31 40 26 44C20 39 14 39 7 40Z" fill={paper} {...ink}/><path d="M27 14L26 44M13 18L21 20M13 24L21 26M33 19L40 18M32 25L39 24M12 31L20 33" {...ink}/><path d="M34 10V27L39 23L42 26V10Z" fill={wash} {...ink}/><path d="M10 44C17 42 21 44 26 47C31 43 37 42 43 44" {...ink}/>
  </>:kind==='ml'?<>
   <path d="M19 8H32M21 8V22L10 39Q9 44 15 44H38Q43 44 40 39L30 22V8" fill={paper} {...ink}/><path d="M16 31C23 25 30 35 36 30L40 39Q42 43 37 43H16Q11 43 13 39Z" fill={wash} {...ink}/><circle cx="22" cy="35" r="2" fill={accent}/><circle cx="31" cy="38" r="3" fill={paper} {...ink}/><path d="M36 10L40 7L46 10L45 17L39 19L35 15Z M40 8V13L45 16M40 13L36 15" {...ink}/><path d="M8 18L12 16M9 22H13" {...ink}/>
  </>:kind==='account'?<>
   <path d="M9 11L41 9L44 41L8 44Z" fill={paper} {...ink}/><path d="M13 16L37 15" {...ink} opacity=".5"/><circle cx="24" cy="24" r="5" fill={wash} {...ink}/><path d="M15 37C17 28 31 28 34 36" fill={wash} {...ink}/><path d="M38 28L45 31L44 39L38 43L32 38L32 31Z" fill={accent} {...ink}/><path d="M35 35L38 38L42 32" {...ink}/>
  </>:kind==='settings'?<>
   <path d="M9 10L41 12L43 43L8 41Z" fill={paper} {...ink}/><path d="M16 17L35 18M15 26L36 27M15 35L36 36" {...ink}/><path d="M21 13L20 21M30 23L29 31M22 31L21 39" stroke="currentColor" strokeWidth="6"/><path d="M21 14L20 20M30 24L29 30M22 32L21 38" stroke={accent} strokeWidth="3"/><path d="M43 5L44 9L48 10L44 12L43 16L41 12L37 10L41 9Z" fill={wash} {...ink}/>
  </>:kind==='verified'?<>
   <path d="M18 32L14 45L24 41L30 46L34 32" fill={wash} {...ink}/><path d="M26 6L32 10L39 10L41 17L46 23L42 29L41 36L33 38L27 42L20 38L13 37L11 30L7 24L11 18L12 11L20 10Z" fill={paper} {...ink}/><circle cx="26" cy="24" r="10" fill={wash} {...ink}/><path d="M21 24L25 28L32 20" stroke="currentColor" strokeWidth="2.8"/>
  </>:kind==='joined'?<>
   <path d="M8 11L42 14V23C35 23 35 30 42 31L40 42L7 39L8 29C14 29 14 22 8 21Z" fill={paper} {...ink}/><path d="M15 17L32 19L30 34L13 32Z" fill={wash} {...ink}/><path d="M18 24L22 29L30 21M35 17L34 21M33 33L32 38" {...ink}/>
  </>:kind==='target'?<>
   <path d="M9 39L15 34L21 39L27 32L33 38L44 31V44H9Z" fill={wash} {...ink}/><path d="M15 34L18 10L38 12L35 37" fill={paper} {...ink}/><path d="M25 16L26 21L32 22L27 26L27 31L22 28L17 31L19 25L15 22L21 21Z" fill={accent} {...ink}/><path d="M7 45C20 41 30 46 45 42" {...ink}/>
  </>:kind==='chart'?<>
   <path d="M10 9L40 11L44 43L8 44Z" fill={paper} {...ink}/><path d="M15 36V28L21 27V36ZM25 36V22L31 23V36ZM35 36V17L40 18L42 36Z" fill={wash} {...ink}/><path d="M15 18L21 15M9 40L43 39" {...ink}/><path d="M40 5V10M38 7H43" {...ink}/>
  </>:kind==='layers'?<>
   <path d="M7 34L26 25L46 33L27 44Z" fill={wash} {...ink}/><path d="M7 25L26 16L46 24L27 35Z" fill={paper} {...ink}/><path d="M7 16L26 7L46 15L27 26Z" fill={wash} {...ink}/><path d="M19 16L25 18L34 13" {...ink}/>
  </>:<>
   <path d="M14 7L40 12L36 44L9 39Z" fill={wash} {...ink}/><path d="M9 12L34 9L39 39L14 44Z" fill={paper} {...ink}/><path d="M16 20L28 18M17 26L31 24M18 32L28 30M19 38L31 36" {...ink}/><path d="M39 8L41 12L46 13L42 16L41 21L38 17L34 16L37 12Z" fill={accent} {...ink}/>
  </>}
 </svg>;
}
