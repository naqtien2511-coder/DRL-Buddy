import {api} from './api.js';

// Shared by page-wide drop, SyncCard drop, file picker and pasted JSON. Acquire
// synchronously BEFORE file.text(), not after a React busy update / async read.
let busy=false;
const listeners=new Set();
const publish=value=>{busy=value;for(const listener of listeners)listener();};
export const syncImportState={subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},getSnapshot:()=>busy};

export async function importSyncJson({file,text,onRead}={}){
 if(busy)return null;
 publish(true);
 try{
  if(file&&!file.name.toLowerCase().endsWith('.json'))throw new Error('Chỉ nhận file .json đã xuất từ HCMUS.');
  let raw=text;
  if(file){try{raw=await file.text();}catch{throw new Error('Không đọc được file. Bạn thử chọn lại file JSON nhé.');}}
  onRead?.(raw||'');
  let payload;
  try{payload=JSON.parse(raw);}catch{throw new Error('JSON không hợp lệ. Kiểm tra lại file hoặc nội dung đã dán nhé.');}
  const result=await api.post('/sync',{payload});
  if(!result||typeof result!=='object')throw new Error('Máy chủ chưa xác nhận kết quả đồng bộ. Bạn thử lại nhé.');
  return result;
 }finally{publish(false);}
}
