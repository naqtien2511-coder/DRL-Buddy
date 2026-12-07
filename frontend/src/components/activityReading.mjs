export function activityPoints(a={}){
 const raw=String(a.score_range||'Chưa rõ').trim();
 return /^\d+(?:[.,]\d+)?(?:[–-]\d+(?:[.,]\d+)?)?đ$/.test(raw)?`+${raw}`:raw;
}
const plain=t=>String(t||'').normalize('NFC').replace(/\s+/g,' ').trim().toLocaleLowerCase('vi');
export function activityTeaser(a={}){
 const text=String(a.preview||'').trim();
 if(!text||[a.title,a.source_title].some(t=>t&&plain(t)===plain(text)))return 'Xem nội dung, thời gian và điều kiện tham gia trong bài gốc.';
 return text;
}
