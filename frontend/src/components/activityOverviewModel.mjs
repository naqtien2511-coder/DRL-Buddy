/** Defensive read-only presentation model, including older/partial API shapes.
 * List previews are explicitly labelled fallbacks, never invented from titles. */
const text=value=>typeof value==='string'?value.trim():'';
const list=value=>[...new Set((Array.isArray(value)?value:typeof value==='string'?[value]:[]).map(text).filter(Boolean))];
export function overviewModel(raw,activity={}){
 const data=raw&&typeof raw==='object'?raw:{};
 const result={intro:text(data.intro),source_text:text(data.source_text),key_terms:list(data.key_terms),from_preview:false};
 for(const key of ['highlights','audience','registration','notes','preparation'])result[key]=list(data[key]);
 if(!result.intro&&!result.highlights.length&&result.source_text){
  const paragraphs=result.source_text.split(/\n+/).map(s=>s.trim()).filter(s=>s.length>40&&s!==activity.title&&!/^(https?:|(?:thời gian|địa điểm|liên hệ|time|venue|location|contact|date)\s*:)/iu.test(s));
  if(paragraphs.length){result.intro=paragraphs[0];result.highlights=paragraphs.slice(1,3);}
 }
 const hasText=()=>Boolean(result.intro||result.source_text||['highlights','audience','registration','notes','preparation'].some(key=>result[key].length));
 if(!hasText()&&text(activity.preview)){result.intro=text(activity.preview);result.from_preview=true;}
 result.has_content=hasText(); // Do not trust a stale/missing has_content flag.
 return result;
}
