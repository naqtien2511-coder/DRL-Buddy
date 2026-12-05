/** Read-only display derivations. Never infer missing dates, school periods or goals. */
const DAY=86400000;
export function dateKey(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}/.test(value))return null;
 const text=value.slice(0,10),stamp=Date.parse(`${text}T00:00:00Z`);
 if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==text)return null;
 if(value.length===10)return text;
 const time=value.match(/^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})?$/);
 if(!time||Number(time[1])>23||Number(time[2])>59||Number(time[3]||0)>59)return null;
 const d=new Date(value.replace(' ','T')+(time[4]?'':'Z'));
 if(!time[4])return Number.isNaN(+d)?null:text;
 return Number.isNaN(+d)?null:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
}
const ordinal=key=>Date.parse(`${key}T00:00:00Z`)/DAY;
export const todayKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function activityStreak(completed,today=todayKey()){
 if(!Array.isArray(completed)||!dateKey(today))return null;
 if(!completed.length)return 0;
 const keys=completed.map(item=>dateKey(item?.start_time));
 if(keys.some(key=>!key))return null;
 const days=new Set(keys.map(ordinal));let cursor=ordinal(today),count=0;
 if(!days.has(cursor))cursor--;
 while(days.has(cursor)){count++;cursor--;}
 return count;
}
const days=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
function weekday(value){
 const text=String(value||'').trim().toLowerCase();
 return days.findIndex((day,i)=>[day,day.slice(0,3),`thứ ${i+2}`,`t${i+2}`,...(i===6?['chủ nhật','cn']:[])].includes(text));
}
export function weeklyClasses(items,today=todayKey()){
 if(!Array.isArray(items)||!dateKey(today))return null;
 const now=ordinal(today),dow=(new Date(`${today}T00:00:00Z`).getUTCDay()+6)%7,monday=now-dow;
 let count=0;
 for(const row of items){
  if(!row||typeof row!=='object')continue;
  if(row.event_type==='personal'||Number(row.is_demo)===1)continue;
  if(row.event_date){const key=dateKey(row.event_date);if(key&&ordinal(key)>=monday&&ordinal(key)<monday+7)count++;continue;}
  const day=weekday(row.day_of_week);if(day<0)continue;
  const until=row.repeat_until?dateKey(row.repeat_until):null;
  if(row.repeat_until&&!until)continue;
  if(!until||ordinal(until)>=monday+day)count++;
 }
 return count;
}
export function semesterGoal(profile={}){
 profile=profile??{};
 const valid=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
 return {current:valid(profile.current_total_score)?profile.current_total_score:null,target:valid(profile.target_score)&&profile.target_score>0?profile.target_score:null};
}
