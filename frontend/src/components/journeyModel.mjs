/** Private, browser-side journey calculations. No network, geocoding or traffic guesses. */
import {activityMap} from './activityMap.mjs';
export const CAMPUSES={
 NVC:{label:'Nguyễn Văn Cừ',query:'Trường Đại học Khoa học tự nhiên, 227 Nguyễn Văn Cừ, Thành phố Hồ Chí Minh'},
 LT:{label:'Linh Trung / ĐHQG',query:'Trường Đại học Khoa học tự nhiên, cơ sở Linh Trung, Khu đô thị Đại học Quốc gia TP.HCM'},
};
export const MODES=[{id:'two-wheeler',label:'Xe máy'},{id:'driving',label:'Ô tô'},{id:'transit',label:'Công cộng'},{id:'walking',label:'Đi bộ'},{id:'bicycling',label:'Xe đạp'}];
export const DEFAULT_JOURNEY={home:'',campus:'NVC',customSchool:'',viaSchool:true,mode:'',secondMode:'inherit',eventId:'',title:'',venue:'',arrival:'',firstMinutes:'',secondMinutes:'',stayMinutes:'',bufferMinutes:'15'};
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
export const cleanAddress=value=>typeof value==='string'?value.replace(/[\x00-\x1f|]/g,' ').replace(/\s+/g,' ').trim().slice(0,300):'';
export function physicalAddress(value){
 const clean=cleanAddress(value),n=normalize(clean);
 if(clean.length<5||/[<>]/.test(clean)||/^(?:phong|hoi truong|giang duong|tang|toa|sanh)\s+[\w-]+$/.test(n))return '';
 return activityMap(clean)?clean:'';
}
export function eventDraft(activity={}){
 const location=physicalAddress(activity.location),campus=normalize(activity.campus).replace(/[^a-z]/g,'');
 let venue=location,precision='';
 const online=/truc tuyen|\bonline\b|\bzoom\b|\bteams\b|google meet|https?:\/\//.test(normalize(activity.location));
 if(!venue&&!online&&/^(phong|hoi truong|giang duong|tang|toa|sanh)\s/.test(normalize(activity.location))){
  if(['nvc','nguyenvancu'].includes(campus)){venue=CAMPUSES.NVC.query;precision='Bài chỉ có phòng/cơ sở: điểm đến là cơ sở NVC, không phải vị trí phòng đã xác minh.';}
  if(['lt','linhtrung','dhqg'].includes(campus)){venue=CAMPUSES.LT.query;precision='Bài chỉ có phòng/cơ sở: điểm đến là cơ sở Linh Trung, cần đối chiếu phòng và cổng vào.';}
 }
 return {eventId:activity.id==null?'':String(activity.id),title:String(activity.title||'').slice(0,300),venue,arrival:[true,1,'1'].includes(activity.missing_time)||[true,1,'1'].includes(activity.is_missing_time)?'':toVietnamInput(activity.start_time),precision,online};
}
export function schoolQuery(draft){return draft.campus==='custom'?physicalAddress(draft.customSchool):CAMPUSES[draft.campus]?.query||'';}
export function modeLabel(mode){return MODES.find(m=>m.id===mode)?.label||'Chưa chọn';}
export function directionLink(origin,destination,mode,waypoints=[]){
 const from=physicalAddress(origin),to=physicalAddress(destination);
 if(!from||!to||!MODES.some(m=>m.id===mode)||!Array.isArray(waypoints)||waypoints.length>3)return '';
 if(mode==='transit'&&waypoints.length)return '';
 const via=waypoints.map(physicalAddress);if(via.some(s=>!s))return '';
 const q=new URLSearchParams({api:'1',origin:from,destination:to,travelmode:mode});
 if(via.length)q.set('waypoints',via.join('|'));
 const url=`https://www.google.com/maps/dir/?${q}`;
 return url.length<=2048?url:'';
}
export function journeyLinks(draft){
 const home=physicalAddress(draft.home),school=schoolQuery(draft),venue=physicalAddress(draft.venue);
 const mode2=draft.secondMode==='inherit'?draft.mode:draft.secondMode;
 const legs=draft.viaSchool?[
  {id:'first',label:'Nhà → Trường',from:home,to:school,mode:draft.mode},
  {id:'second',label:'Trường → Sự kiện',from:school,to:venue,mode:mode2},
 ]:[{id:'first',label:'Nhà → Sự kiện',from:home,to:venue,mode:draft.mode}];
 const full=draft.viaSchool?(mode2===draft.mode&&draft.mode!=='transit'?directionLink(home,venue,draft.mode,[school]):''):directionLink(home,venue,draft.mode);
 return {legs:legs.map(leg=>({...leg,url:directionLink(leg.from,leg.to,leg.mode)})),full,
  splitOnly:!!draft.viaSchool&&!full};
}
/** Parse an explicitly supplied Vietnamese local date/time, never host-machine local time. */
export function parseVietnamInput(value){
 const m=typeof value==='string'&&/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
 if(!m)return null;
 const [y,mo,d,h,mi]=m.slice(1).map(Number);
 if(y<2000||y>2100||mo<1||mo>12||d<1||d>31||h>23||mi>59)return null;
 const check=new Date(Date.UTC(y,mo-1,d,h,mi));
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)return null;
 return Date.UTC(y,mo-1,d,h-7,mi);
}
export function vietnamInput(ms){
 if(!Number.isFinite(ms))return '';
 return new Date(ms+7*3600e3).toISOString().slice(0,16);
}
export function toVietnamInput(raw){
 if(typeof raw!=='string')return '';
 const text=raw.trim();
 if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/.test(text)){
  if(parseVietnamInput(text.replace(' ','T').slice(0,16))===null)return '';
  const ms=Date.parse(text.replace(' ','T'));return Number.isFinite(ms)?vietnamInput(ms):'';
 }
 if(!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::[0-5]\d(?:\.\d+)?)?$/.test(text))return '';
 const value=text.replace(' ','T').slice(0,16);
 return parseVietnamInput(value)===null?'':value;
}
export function timeText(ms){return vietnamInput(ms).slice(11)||'—:—';}
export function dateText(ms){const s=vietnamInput(ms);return s?`${s.slice(8,10)}/${s.slice(5,7)}/${s.slice(0,4)}`:'Chưa có ngày';}
const minutes=(value,max)=>/^(?:0|[1-9]\d{0,3})$/.test(String(value))&&Number(value)<=max?Number(value):null;
export const draftSignature=d=>JSON.stringify(Object.keys(DEFAULT_JOURNEY).map(k=>d[k]));
export function buildJourney(draft,now=Date.now()){
 const errors={};
 if(!physicalAddress(draft.home))errors.home='Nhập địa chỉ hoặc tọa độ xuất phát đủ rõ.';
 if(draft.viaSchool&&!schoolQuery(draft))errors.school='Chọn cơ sở hoặc nhập địa chỉ trường đủ rõ.';
 if(!physicalAddress(draft.venue))errors.venue='Cần địa điểm thực tế đủ rõ; không chỉ phòng, liên kết hay hoạt động online.';
 if(!MODES.some(m=>m.id===draft.mode))errors.mode='Chọn phương tiện cho chặng đầu.';
 const mode2=draft.secondMode==='inherit'?draft.mode:draft.secondMode;
 if(draft.viaSchool&&draft.secondMode!=='inherit'&&!MODES.some(m=>m.id===mode2))errors.mode='Chọn phương tiện hợp lệ cho chặng sau.';
 const start=parseVietnamInput(draft.arrival);
 if(start===null)errors.arrival='Nhập ngày và giờ bắt đầu hợp lệ, theo giờ Việt Nam.';
 const first=minutes(draft.firstMinutes,720),second=draft.viaSchool?minutes(draft.secondMinutes,720):0;
 const stay=draft.viaSchool?minutes(draft.stayMinutes,1440):0,buffer=minutes(draft.bufferMinutes,180);
 if(first===null)errors.firstMinutes='Nhập 0–720 phút, dựa trên bản đồ hoặc kinh nghiệm của bạn.';
 if(second===null)errors.secondMinutes='Nhập 0–720 phút cho chặng sau.';
 if(stay===null)errors.stayMinutes='Nhập 0–1.440 phút ở trường (0 nếu chỉ ghé qua).';
 if(buffer===null)errors.bufferMinutes='Thời gian đến sớm từ 0–180 phút.';
 if(Object.keys(errors).length)return {ok:false,errors};
 const arrive=start-buffer*60000,schoolLeave=arrive-second*60000,schoolArrive=schoolLeave-stay*60000;
 const departure=(draft.viaSchool?schoolArrive:arrive)-first*60000;
 const links=journeyLinks(draft);
 if(links.legs.some(leg=>!leg.url))return {ok:false,errors:{venue:'Địa chỉ quá dài hoặc chưa hợp lệ để mở bản đồ. Hãy dùng địa chỉ ngắn, rõ ràng.'}};
 const legs=links.legs.map((leg,i)=>({...leg,start:i===0?departure:schoolLeave,end:i===0?(draft.viaSchool?schoolArrive:arrive):arrive,minutes:i===0?first:second}));
 const warnings=[];
 if(departure<now)warnings.push('Giờ khởi hành đã qua. Hãy kiểm tra lại ngày, giờ hoặc thời lượng trước khi dùng.');
 if(first===0||(draft.viaSchool&&second===0))warnings.push('Có chặng được nhập 0 phút. Chỉ dùng nếu thực sự không cần di chuyển.');
 if(!String(draft.title||'').trim())warnings.push('Chưa có tên sự kiện; lịch tải xuống sẽ dùng tên “Hoạt động”.');
 return {ok:true,errors:{},signature:draftSignature(draft),title:(String(draft.title||'').trim()||'Hoạt động').slice(0,300),venue:physicalAddress(draft.venue),home:physicalAddress(draft.home),school:draft.viaSchool?schoolQuery(draft):'',campus:draft.campus,viaSchool:!!draft.viaSchool,
  departure,schoolArrive,schoolLeave,arrive,start,first,second,stay,buffer,totalTravel:first+second,totalMinutes:first+second+stay+buffer,legs,links,warnings,createdAt:now};
}
export function weekdayIndex(raw){
 const s=normalize(raw).replace(/[\s._-]/g,'');
 const map={'8':0,'2':1,'3':2,'4':3,'5':4,'6':5,'7':6,sun:0,sunday:0,cn:0,chunhat:0,mon:1,monday:1,thu2:1,t2:1,tue:2,tuesday:2,thu3:2,t3:2,wed:3,wednesday:3,thu4:3,t4:3,thu:4,thursday:4,thu5:4,t5:4,fri:5,friday:5,thu6:5,t6:5,sat:6,saturday:6,thu7:6,t7:6};
 return Object.hasOwn(map,s)?map[s]:null;
}
/** Check only intervals actually spent travelling, not time intentionally spent at school. */
export function travelConflicts(plan,schedule=[]){
 if(!plan?.ok||!Array.isArray(schedule))return [];
 const out=[];
 for(const leg of plan.legs){
  if(leg.end<=leg.start)continue;
  const previousDay=vietnamInput(leg.start-86400e3).slice(0,10);
  const firstDay=vietnamInput(leg.start).slice(0,10),lastDay=vietnamInput(leg.end).slice(0,10);
  for(const date of new Set([previousDay,firstDay,lastDay])){
   const day=new Date(`${date}T12:00:00+07:00`).getUTCDay();
   for(const item of schedule){
    const fixed=String(item.event_date||'').slice(0,10),until=String(item.repeat_until||'').slice(0,10);
    if(fixed?fixed!==date:weekdayIndex(item.day_of_week)!==day)continue;
    if(!fixed&&until&&date>until)continue;
    const clock=value=>/^(?:[01]\d|2[0-3]):[0-5]\d(?::\d{2})?$/.test(String(value||''))?String(value).slice(0,5):'';
    const from=clock(item.start_time),to=clock(item.end_time);if(!from||!to)continue;
    const a=parseVietnamInput(`${date}T${from}`);let b=parseVietnamInput(`${date}T${to}`);
    if(a===null||b===null||b===a)continue;
    if(b<a)b+=86400e3;
    if(leg.start<b&&leg.end>a&&!out.some(x=>x.id===item.id&&x.leg===leg.id&&x.date===date))out.push({id:item.id,leg:leg.id,date,title:item.course_name||item.name||'Lịch đã lưu',from,to,label:leg.label});
   }
  }
 }
 return out;
}
/** Fold by UTF-8 octets, escape text (including CR/LF), never include home coordinates. */
export function calendarText(value){return String(value??'').replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
export function foldCalendar(line){let rows=[],chunk='',size=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(size+n>74){rows.push(chunk);chunk=' ';size=1;}chunk+=c;size+=n;}rows.push(chunk);return rows.join('\r\n');}
export function journeyCalendar(plan,now=Date.now()){
 if(!plan?.ok)return '';
 const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DRL Buddy//Journey//VI','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 plan.legs.forEach((leg,i)=>{
  lines.push('BEGIN:VEVENT',`UID:journey-${now}-${i}@drl-buddy.local`,`DTSTAMP:${stamp(now)}`,`DTSTART:${stamp(leg.start)}`,`DTEND:${stamp(Math.max(leg.end,leg.start+60000))}`,
   `SUMMARY:${calendarText(`${i===0?'Khởi hành':'Đi tiếp'} · ${plan.title}`)}`,
   `LOCATION:${calendarText(leg.to)}`,
   `DESCRIPTION:${calendarText(`${leg.label}. Thời lượng do bạn nhập: ${leg.minutes} phút. Đến sớm ${plan.buffer} phút. Giờ Việt Nam UTC+7. Không phải thời gian giao thông trực tiếp. Nhập tệp vào ứng dụng lịch và bật thông báo để nhận nhắc.`)}`,
   'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:Đến giờ chuẩn bị khởi hành','END:VALARM','END:VEVENT');
 });
 lines.push('END:VCALENDAR');return lines.map(foldCalendar).join('\r\n')+'\r\n';
}
export function preferenceKey(scope){return `drl_journey_v1:${/^user:\d+$/.test(String(scope))?scope:'guest'}`;}
export function readJourneyPreferences(storage,scope){
 try{const raw=JSON.parse(storage.getItem(preferenceKey(scope))||'null');if(!raw||raw.remember!==true)return {};
  return {home:cleanAddress(raw.home),campus:(Object.hasOwn(CAMPUSES,raw.campus)||raw.campus==='custom')?raw.campus:'NVC',customSchool:cleanAddress(raw.customSchool),mode:MODES.some(m=>m.id===raw.mode)?raw.mode:'',viaSchool:raw.viaSchool!==false,remember:true};
 }catch{return {};}
}
export function saveJourneyPreferences(storage,scope,draft){
 try{storage.setItem(preferenceKey(scope),JSON.stringify({home:cleanAddress(draft.home),campus:(Object.hasOwn(CAMPUSES,draft.campus)||draft.campus==='custom')?draft.campus:'NVC',customSchool:cleanAddress(draft.customSchool),mode:MODES.some(m=>m.id===draft.mode)?draft.mode:'',viaSchool:!!draft.viaSchool,remember:true}));return true;}catch{return false;}
}
export function clearJourneyPreferences(storage,scope){try{storage.removeItem(preferenceKey(scope));return true;}catch{return false;}}
