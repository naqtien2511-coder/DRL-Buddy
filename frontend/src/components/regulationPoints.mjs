/** Display-only parse; bounds/roles, signs and per-event units are not recalculated. */
export function regulationPoints(points=''){
 const original=String(points),parts=original.split(';').map(s=>s.trim());
 const unitLabel=s=>s?.trim().replace(/^\//,'mỗi ')||'';
 if(parts.length===1){
  const m=original.match(/^([+−-]\d+(?:[.,]\d+)?)\s*điểm(.*)$/u);
  if(m)return {kind:'single',value:`${m[1]}đ`,unit:unitLabel(m[2]),original};
 }
 if(parts.length>1){
  const rows=parts.map(s=>s.match(/^(.+):\s*([+−-]\d+(?:[.,]\d+)?)(?:\s*điểm(.*))?$/u));
  if(rows.every(Boolean)&&new Set(rows.map(m=>m[3]?.trim()).filter(Boolean)).size<=1)return {kind:'tiers',rows:rows.map(m=>({label:m[1].trim(),value:`${m[2]}đ`})),unit:unitLabel(rows.at(-1)[3]),original};
 }
 return {kind:'text',original};
}
