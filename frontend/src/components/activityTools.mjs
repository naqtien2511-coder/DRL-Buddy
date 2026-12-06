const safeUrl=value=>typeof value==='string'&&/^https?:\/\//i.test(value)&&!/[\r\n]/.test(value)?value:'';
export function participationText(a={}){
 return [a.title||'Hoạt động',a.start_time&&`Thời gian: ${a.start_time}`,a.end_time&&`Kết thúc: ${a.end_time}`,a.registration_deadline&&`Hạn đăng ký: ${a.registration_deadline}`,a.location&&`Địa điểm: ${a.location}`,safeUrl(a.registration_url)&&`Đăng ký: ${a.registration_url}`,safeUrl(a.url)&&`Bài gốc: ${a.url}`].filter(Boolean).join('\n');
}
function dateInfo(value){
 if(typeof value!=='string')return null;
 const m=value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/i);if(!m)return null;
 const [,y,mo,d,h,mi,se,zone]=m,stamp=Date.UTC(+y,+mo-1,+d,+(h||0),+(mi||0),+(se||0)),check=new Date(stamp);
 if(check.getUTCFullYear()!==+y||check.getUTCMonth()!==+mo-1||check.getUTCDate()!==+d||+(h||0)>23||+(mi||0)>59||+(se||0)>59)return null;
 if(h===undefined)return {kind:'date',value:y+mo+d,stamp};
 if(zone){const parsed=new Date(value.replace(' ','T'));if(Number.isNaN(parsed.getTime()))return null;return {kind:'utc',value:parsed.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z'),stamp:parsed.getTime()};}
 return {kind:'local',value:`${y}${mo}${d}T${h}${mi}${se||'00'}`,stamp:stamp-7*3600000};
}
const escape=value=>String(value||'').replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line){let result='',width=0;for(const char of line){const bytes=new TextEncoder().encode(char).length;if(width+bytes>75){result+='\r\n ';width=1;}result+=char;width+=bytes;}return result;}
export function activityCalendar(a={},now=new Date()){
 const start=dateInfo(a.start_time);if(!start)return null;
 const property=(key,date)=>`${key}${date.kind==='date'?';VALUE=DATE':date.kind==='local'?';TZID=Asia/Ho_Chi_Minh':''}:${date.value}`;
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DRL Buddy//Activity//VI','CALSCALE:GREGORIAN'];
 if(start.kind==='local')lines.push('BEGIN:VTIMEZONE','TZID:Asia/Ho_Chi_Minh','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:+0700','TZOFFSETTO:+0700','TZNAME:ICT','END:STANDARD','END:VTIMEZONE');
 lines.push('BEGIN:VEVENT',`UID:drl-buddy-${String(a.id||'event').replace(/[^\w-]/g,'')}-${start.value.replace(/[^\w]/g,'')}@local`,`DTSTAMP:${now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')}`,property('DTSTART',start));
 const end=dateInfo(a.end_time);
 // Unknown duration stays unknown. Date-only events use RFC 5545's one-day
 // default; do not invent a timed duration, alarm, attendance or DRL score.
 if(end&&start.kind!=='date'&&end.kind===start.kind&&end.stamp>start.stamp)lines.push(property('DTEND',end));
 lines.push(`SUMMARY:${escape(a.title||'Hoạt động')}`,`DESCRIPTION:${escape(participationText(a))}`);
 if(a.location)lines.push(`LOCATION:${escape(a.location)}`);if(safeUrl(a.url))lines.push(`URL:${a.url}`);
 lines.push('END:VEVENT','END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
}
