/** Untrusted source metadata stays text; images never create HTML or a proxy request. */
export function articleImageUrl(value){
 if(typeof value!=='string'||value.length>2048||!value.trim())return '';
 try{const u=new URL(value);const h=u.hostname.toLowerCase().replace(/^\[|\]$/g,'');
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!h.includes('.')||/(^|\.)(localhost|local|internal)$/.test(h)||h.includes(':')||/^\d+(\.\d+){3}$/.test(h)&&(/^(0|10|127|169\.254|192\.168)\./.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h))||u.port&&!['80','443'].includes(u.port)||/\.(svg|ico)$/i.test(u.pathname))return '';
  return u.href;
 }catch{return '';}
}
export function articleOrigin(a={}){
 if(a.source_name)return String(a.source_name);
 try{return new URL(a.url||a.source_url).hostname.replace(/^www\./,'');}catch{return a.organizer||'Thông tin hoạt động';}
}
export function publishedDate(value){
 if(!value)return '';
 const d=new Date(String(value).replace(' ','T'));
 return Number.isNaN(d.getTime())?'':d.toLocaleDateString('vi-VN');
}
