import {useRef,useState,useEffect} from 'react';
import {CalendarPlus,Copy,Check} from 'lucide-react';
import {activityCalendar,participationText} from './activityTools.mjs';

/** Local utilities only: no external calendar/API writes and no auto-enrolment. */
export default function ActivityQuickTools({activity}){
 const [copied,setCopied]=useState(false),[copyFallback,setCopyFallback]=useState(false),[message,setMessage]=useState('');
 const timer=useRef(null),copyField=useRef(null);useEffect(()=>()=>clearTimeout(timer.current),[]);
 const calendar=activityCalendar(activity);
 const copy=async()=>{
  try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(participationText(activity));setCopied(true);setMessage('Đã sao chép thông tin tham gia.');clearTimeout(timer.current);timer.current=setTimeout(()=>setCopied(false),1800);}
  catch{setCopyFallback(true);setMessage('Trình duyệt không cho sao chép tự động. Chọn và sao chép nội dung bên dưới.');requestAnimationFrame(()=>{copyField.current?.focus();copyField.current?.select();});}
 };
 const download=()=>{
  if(!calendar)return;const url=URL.createObjectURL(new Blob([calendar],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`hoat-dong-${String(activity.id||'buddy').replace(/[^\w-]/g,'')}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Đã tạo file lịch. Mở file để kiểm tra và thêm vào ứng dụng lịch.');
 };
 return <div className="activity-quick-tools brief-note-field"><div className="activity-tool-buttons"><button type="button" className="btn btn-ghost" onClick={copy}>{copied?<Check size={14}/>:<Copy size={14}/>}Sao chép thông tin</button><button type="button" className="btn btn-ghost" disabled={!calendar} title={calendar?'Tải file .ics, không tự thêm vào lịch':'Chưa có ngày diễn ra hợp lệ để tạo lịch'} onClick={download}><CalendarPlus size={14}/>Tải lịch .ics</button></div>{message&&<p role="status" className="activity-tool-message">{message}</p>}{copyFallback&&<textarea ref={copyField} className="input activity-copy-fallback" readOnly aria-label="Thông tin tham gia để sao chép" value={participationText(activity)}/>}</div>;
}
