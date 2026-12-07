import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {House,GraduationCap,MapPin,Navigation,ArrowUpRight,ArrowRight,Clock3,ShieldCheck,LocateFixed,Save,Trash2,Car,BusFront,Bike,Footprints,Route,CalendarPlus,ClipboardCheck,AlertTriangle,Check,RefreshCw,Info,LockKeyhole,Compass} from 'lucide-react';
import {api} from '../services/api.js';
import PageHeader from '../components/PageHeader.jsx';
import {useToast} from '../context/ToastContext.jsx';
import JourneyScene from '../components/JourneyScene.jsx';
import {CAMPUSES,MODES,DEFAULT_JOURNEY,eventDraft,physicalAddress,journeyLinks,modeLabel,buildJourney,travelConflicts,timeText,dateText,parseVietnamInput,toVietnamInput,draftSignature,journeyCalendar,readJourneyPreferences,saveJourneyPreferences,clearJourneyPreferences} from '../components/journeyModel.mjs';
const ICONS={'two-wheeler':Bike,driving:Car,transit:BusFront,walking:Footprints,bicycling:Bike};
function initialDraft(scope,session,entry){
 let prefs={};try{prefs=readJourneyPreferences(localStorage,scope);}catch{}
 const saved=session?.scope===scope?session:null;
 let draft={...DEFAULT_JOURNEY,...prefs,...(saved?.draft||{})};
 if(entry?.activity&&entry.token!==saved?.entryToken)draft={...draft,...eventDraft(entry.activity)};
 return draft;
}
const smooth=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.querySelector('[data-buddy-motion="off"]');
function MapLink({url,allowed,children,className='btn btn-ghost'}){
 return url&&allowed?<a className={className} href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{children}<ArrowUpRight size={14} aria-hidden="true"/></a>:<button type="button" className={className} disabled>{children}<ArrowUpRight size={14} aria-hidden="true"/></button>;
}
export default function Journey({scope='guest',session,onSessionChange,entry,onOpenSchedule,onOpenWarehouse}){
 const toast=useToast();
 const saved=session?.scope===scope?session:null;
 const [draft,setDraft]=useState(()=>initialDraft(scope,session,entry));
 const [entryToken,setEntryToken]=useState(entry?.token||saved?.entryToken||0);
 const [plan,setPlan]=useState(()=>entry?.activity&&entry.token!==saved?.entryToken?null:saved?.plan||null);
 const [errors,setErrors]=useState({}),[mapsAllowed,setMapsAllowed]=useState(false),[notice,setNotice]=useState('');
 const [activities,setActivities]=useState([]),[schedule,setSchedule]=useState([]),[loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState(''),[scheduleState,setScheduleState]=useState('loading'),[geoBusy,setGeoBusy]=useState(false);
 const [remembered,setRemembered]=useState(()=>{try{return !!readJourneyPreferences(localStorage,scope).remember;}catch{return false;}});
 const [filter,setFilter]=useState('');
 const alive=useRef(true),request=useRef(0),resultRef=useRef(null),formRef=useRef(null),sequence=useRef(saved?.plan?.version||0),geoRequest=useRef(0);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useLayoutEffect(()=>{
  if(entry?.activity&&entry.token!==entryToken){setDraft(old=>({...old,...eventDraft(entry.activity)}));setPlan(null);setEntryToken(entry.token);setErrors({});setNotice('Đã nhận hoạt động. Hãy kiểm tra địa điểm và giờ bắt đầu trước khi lập hành trình.');}
 },[entry,entryToken]);
 useEffect(()=>{onSessionChange?.({scope,draft,plan,entryToken});},[scope,draft,plan,entryToken,onSessionChange]);
 const load=useCallback(async()=>{
  const n=++request.current;setLoading(true);setLoadError('');setScheduleState('loading');
  const [a,s]=await Promise.allSettled([api.get('/activities'),api.get('/schedule')]);
  if(!alive.current||n!==request.current)return;
  if(a.status==='fulfilled'&&Array.isArray(a.value?.items))setActivities(a.value.items);
  else setLoadError('Chưa tải được hoạt động. Bạn vẫn có thể nhập sự kiện bên dưới.');
  if(s.status==='fulfilled'&&Array.isArray(s.value?.items)){setSchedule(s.value.items);setScheduleState('ready');}
  else setScheduleState('error');
  setLoading(false);
 },[]);
 useEffect(()=>{load();return()=>{request.current++;};},[load]);
 const change=(key,value)=>{if(key==='home'){geoRequest.current++;setGeoBusy(false);}setDraft(old=>({...old,[key]:value}));setErrors(old=>({...old,[key]:null}));};
 useEffect(()=>{if(notice)toast(notice,'info');},[notice,toast]);
 const links=journeyLinks(draft),stale=!!plan&&plan.signature!==draftSignature(draft);
 const conflicts=plan&&!stale?travelConflicts(plan,schedule):[];

 const options=activities.filter(a=>!filter||String(a.title||'').toLocaleLowerCase('vi').includes(filter.toLocaleLowerCase('vi'))).sort((a,b)=>(parseVietnamInput(toVietnamInput(a.start_time))??Infinity)-(parseVietnamInput(toVietnamInput(b.start_time))??Infinity));
 const choose=id=>{
  const a=activities.find(it=>String(it.id)===id);
  setDraft(old=>({...old,...(a?eventDraft(a):{eventId:'',title:'',venue:'',arrival:'',precision:'',online:false})}));setErrors({});
 };
 const locate=()=>{
  if(geoBusy)return;
  if(!navigator.geolocation){setNotice('Trình duyệt chưa hỗ trợ vị trí. Bạn nhập địa chỉ xuất phát nhé.');return;}
  const n=++geoRequest.current;setGeoBusy(true);setNotice('Chỉ lấy vị trí khi bạn cho phép. Chưa gửi vị trí này tới máy chủ hoặc bản đồ.');
  navigator.geolocation.getCurrentPosition(position=>{
   if(!alive.current||n!==geoRequest.current)return;
   setGeoBusy(false);const {latitude,longitude}=position.coords;
   if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180){setNotice('Chưa nhận được tọa độ hợp lệ. Bạn nhập địa chỉ giúp Buddy nhé.');return;}
   change('home',`${latitude.toFixed(6)},${longitude.toFixed(6)}`);setNotice('Đã điền vị trí thiết bị. Không đồng nghĩa địa chỉ nhà và chưa được gửi đi.');
  },error=>{if(!alive.current||n!==geoRequest.current)return;setGeoBusy(false);setNotice(error.code===1?'Bạn chưa cấp quyền vị trí. Có thể nhập địa chỉ thủ công; các chức năng khác vẫn dùng được.':'Chưa lấy được vị trí. Kiểm tra quyền trình duyệt/kết nối hoặc nhập địa chỉ thủ công.');},{enableHighAccuracy:false,timeout:10000,maximumAge:60000});
 };
 const savePreferences=()=>{
  if(!physicalAddress(draft.home)){setErrors(old=>({...old,home:'Nhập địa chỉ xuất phát đủ rõ trước khi ghi nhớ.'}));document.getElementById('journey-home')?.focus();return;}
  let ok=false;try{ok=saveJourneyPreferences(localStorage,scope,draft);}catch{}
  setRemembered(ok);setNotice(ok?'Đã nhớ điểm xuất phát, cơ sở và phương tiện trên trình duyệt này, riêng theo tài khoản. Không đồng bộ lên máy chủ.':'Trình duyệt đang chặn lưu trữ. Thông tin vẫn dùng được trong phiên, nhưng chưa được ghi nhớ.');
 };
 const forget=()=>{
  geoRequest.current++;setGeoBusy(false);
  let ok=false;try{ok=clearJourneyPreferences(localStorage,scope);}catch{}
  setDraft(old=>({...old,home:''}));setPlan(null);setMapsAllowed(false);setRemembered(false);setErrors({});
  setNotice(ok?'Đã xóa địa chỉ được ghi nhớ và hành trình trong phiên này.':'Đã bỏ địa chỉ trong phiên. Trình duyệt chặn truy cập bộ nhớ; hãy kiểm tra/xóa dữ liệu trang nếu trước đó đã lưu.');
 };
 const makePlan=e=>{
  e.preventDefault();const next=buildJourney(draft);setErrors(next.errors||{});
  if(!next.ok){const field=Object.keys(next.errors)[0];requestAnimationFrame(()=>{(formRef.current?.querySelector(`[name="${field}"]`)||formRef.current?.querySelector('[aria-invalid="true"]')||formRef.current)?.focus();});return;}
  setPlan({...next,version:++sequence.current});setNotice('Đã lập lịch khởi hành từ thời lượng bạn nhập. Chưa phải thời gian giao thông trực tiếp.');
  requestAnimationFrame(()=>{resultRef.current?.focus({preventScroll:true});if(innerWidth<900)resultRef.current?.scrollIntoView({block:'start',behavior:smooth()?'smooth':'instant'});});
 };
 const download=()=>{
  if(!plan||stale)return;
  const text=journeyCalendar(plan);const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='DRL-Buddy-hanh-trinh.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
  setNotice('Đã tạo tệp lịch, không kèm địa chỉ nhà. Cần nhập vào ứng dụng lịch và bật thông báo; tải tệp không tự bật nhắc.');
 };
 const copy=async()=>{
  if(!plan||stale)return;
  const text=[`Hành trình · ${plan.title}`,`Khởi hành ${timeText(plan.departure)} · ${dateText(plan.departure)}`,...(plan.viaSchool?[`Đến trường ${timeText(plan.schoolArrive)} · ở trường ${plan.stay} phút`,`Rời trường ${timeText(plan.schoolLeave)}`]:[]),`Đến sự kiện ${timeText(plan.arrive)} · bắt đầu ${timeText(plan.start)}`,`Địa điểm sự kiện: ${plan.venue}`,'Thời gian tự nhập, cần kiểm tra bản đồ. Không kèm địa chỉ nhà.'].join('\n');
  try{await navigator.clipboard.writeText(text);if(alive.current)setNotice('Đã sao chép lịch trình, không kèm địa chỉ nhà.');}catch{if(alive.current)setNotice('Trình duyệt chưa cho sao chép. Bạn có thể tải tệp lịch thay thế.');}
 };
 const error=(key)=>errors[key]?<span className="journey-field-error" id={`journey-${key}-error`} role="alert">{errors[key]}</span>:null;
 const modeIcon=ICONS[draft.mode]||Compass,ModeIcon=modeIcon;
 return <div className="journey-page space-y-5">
  <PageHeader title="Hành trình của bạn" subtitle="Từ nhà đến trường, rồi đến hoạt động. Sắp xếp một ngày gọn hơn, theo nhịp riêng của bạn." variant="journey" icon={Route} art={<JourneyScene compact viaSchool={draft.viaSchool}/>}/>
  <section className="journey-overview" aria-label="Cách lập hành trình">
   <div className="journey-overview-heading"><span className="journey-eyebrow"><span className="journey-live-dot"/>MỖI ĐIỂM DỪNG, MỘT KẾ HOẠCH</span><span className="journey-private-badge"><LockKeyhole size={13}/>Địa chỉ ở lại trình duyệt</span></div>
   <ol className="journey-stepper"><li><span>01</span><div><b>Chọn điểm đi & đến</b><small>Nhà · trường · sự kiện</small></div></li><li><span>02</span><div><b>Kiểm tra thời gian</b><small>Mở bản đồ, nhập số phút</small></div></li><li><span>03</span><div><b>Khởi hành có chuẩn bị</b><small>Lịch trình & nhắc lịch</small></div></li></ol>
  </section>
  <div className="journey-workspace">
   <form className="card journey-form" ref={formRef} onSubmit={makePlan} noValidate>
    <header className="journey-section-title"><span className="journey-icon-tile"><Navigation size={21}/></span><div><span className="journey-eyebrow">01 / ĐIỂM DỪNG</span><h2>Bạn sẽ đi đâu hôm nay?</h2></div></header>
    <section className="journey-form-section">
     <label className="fld" htmlFor="journey-home"><span><House size={16}/>Điểm xuất phát</span><input id="journey-home" name="home" aria-label="Điểm xuất phát" aria-required="true" className="input" autoComplete="off" maxLength={300} value={draft.home} onChange={e=>change('home',e.target.value)} placeholder="Địa chỉ nhà, điểm hẹn hoặc tọa độ" aria-invalid={!!errors.home} aria-describedby={errors.home?'journey-home-error':'journey-home-privacy'}/>{error('home')}</label>
     <p id="journey-home-privacy" className="journey-hint">Bạn tự nhập ở đây. Không cần gửi trong chat; không đưa địa chỉ vào API của ứng dụng.</p>
     <div className="journey-local-actions"><button className="journey-text-button" type="button" onClick={locate} disabled={geoBusy}><LocateFixed size={14}/>{geoBusy?'Đang xin vị trí…':'Dùng vị trí thiết bị'}</button><button className="journey-text-button" type="button" onClick={savePreferences}><Save size={14}/>{remembered?'Cập nhật ghi nhớ':'Nhớ trên thiết bị'}</button><button className="journey-text-button is-muted" type="button" onClick={forget}><Trash2 size={14}/>Xóa địa chỉ</button></div>
    </section>
    <section className="journey-form-section">
     <div className="journey-stop-switch"><div><GraduationCap size={18}/><span><b>Ghé trường trước sự kiện</b><small>Tắt nếu đi thẳng từ điểm xuất phát</small></span></div><button type="button" role="switch" aria-label="Ghé trường trước sự kiện" aria-checked={draft.viaSchool} className="journey-switch" onClick={()=>change('viaSchool',!draft.viaSchool)}><i/></button></div>
     {draft.viaSchool&&<div className="journey-school-fields"><label className="fld">Cơ sở trường<select aria-label="Cơ sở trường" name="school" className="input" value={draft.campus} onChange={e=>change('campus',e.target.value)}><option value="NVC">Nguyễn Văn Cừ · 227 Nguyễn Văn Cừ</option><option value="LT">Linh Trung · ĐHQG-HCM</option><option value="custom">Địa điểm trường khác</option></select></label>{draft.campus==='custom'&&<label className="fld">Địa chỉ trường<input className="input" maxLength={300} value={draft.customSchool} onChange={e=>change('customSchool',e.target.value)} placeholder="Tên trường, đường, tỉnh/thành"/></label>}{error('school')}</div>}
    </section>
    <section className="journey-form-section">
     <div className="journey-label-row"><h3><MapPin size={17}/>Sự kiện / hoạt động</h3><button type="button" className="journey-text-button" onClick={load} disabled={loading}><RefreshCw size={13}/>{loading?'Đang tải':'Tải lại'}</button></div>
     {loadError&&<p className="journey-inline-warning" role="status">{loadError}</p>}
     <label className="fld">Tìm trong kho<input type="search" className="input" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Tên hoạt động bạn quan tâm…"/></label>
     <label className="fld">Chọn hoạt động<select aria-label="Chọn hoạt động" className="input" value={draft.eventId} onChange={e=>choose(e.target.value)}><option value="">Tự nhập hoặc chọn hoạt động đã lưu</option>{draft.eventId&&!options.some(a=>String(a.id)===draft.eventId)&&<option value={draft.eventId}>{draft.title||'Hoạt động đã chọn'}</option>}{options.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
     <label className="fld">Tên sự kiện<input className="input" maxLength={300} value={draft.title} onChange={e=>change('title',e.target.value)} placeholder="Ví dụ: Workshop kỹ năng học tập"/></label>
     <label className="fld">Địa điểm sự kiện<input name="venue" aria-label="Địa điểm sự kiện" aria-required="true" aria-describedby={errors.venue?"journey-venue-error":undefined} className="input" maxLength={300} value={draft.venue} onChange={e=>change('venue',e.target.value)} placeholder="Tên địa điểm và địa chỉ, không chỉ số phòng" aria-invalid={!!errors.venue}/>{error('venue')}</label>
     {draft.online&&<p className="journey-inline-warning"><Info size={14}/>Bài có địa điểm trực tuyến/hỗn hợp. Chỉ lập chặng đi nếu bạn xác nhận có nơi tham dự trực tiếp.</p>}
     {draft.precision&&<p className="journey-hint">{draft.precision}</p>}
     <label className="fld">Giờ bắt đầu · giờ Việt Nam (UTC+7)<input name="arrival" aria-label="Giờ bắt đầu · giờ Việt Nam (UTC+7)" aria-required="true" aria-describedby={errors.arrival?"journey-arrival-error":undefined} type="datetime-local" className="input" value={draft.arrival} onChange={e=>change('arrival',e.target.value)} aria-invalid={!!errors.arrival}/>{error('arrival')}</label>
     <p className="journey-hint">Giờ và địa điểm từ bài đăng cần được đối chiếu. Thiếu giờ sẽ không tự gán 00:00.</p>
    </section>
    <section className="journey-form-section">
     <div className="journey-section-title is-small"><span className="journey-icon-tile"><ModeIcon size={18}/></span><div><span className="journey-eyebrow">02 / DI CHUYỂN</span><h3>Chọn cách bạn muốn đi</h3></div></div>
     <div className="journey-modes" role="group" aria-label="Phương tiện chặng đầu" aria-invalid={!!errors.mode}>{MODES.map(m=>{const Icon=ICONS[m.id];return <button name={m.id===MODES[0].id?'mode':undefined} key={m.id} type="button" className={draft.mode===m.id?'is-selected':''} aria-pressed={draft.mode===m.id} onClick={()=>change('mode',m.id)}><Icon size={19}/><span>{m.label}</span>{draft.mode===m.id&&<Check size={12} className="journey-mode-check"/>}</button>;})}</div>{error('mode')}
     {draft.viaSchool&&<label className="fld journey-secondary-mode">Phương tiện Trường → Sự kiện<select aria-label="Phương tiện Trường → Sự kiện" className="input" value={draft.secondMode} onChange={e=>change('secondMode',e.target.value)}><option value="inherit">Như chặng đầu</option>{MODES.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>}
     <div className="journey-map-permission"><ShieldCheck size={18}/><label><input type="checkbox" checked={mapsAllowed} onChange={e=>setMapsAllowed(e.target.checked)}/><span>Cho phép chia sẻ các điểm đi/đến với Google Maps <b>khi tôi bấm mở chỉ đường</b>.</span></label></div>
     <div className="journey-leg-links">{links.legs.map(leg=><MapLink key={leg.id} url={leg.url} allowed={mapsAllowed}><Navigation size={14}/>{leg.label}</MapLink>)}</div>
     <p className="journey-hint">Nhập đủ địa điểm, chọn phương tiện và đồng ý chia sẻ để mở bản đồ. Chưa có dữ liệu giao thông trực tiếp trong ứng dụng.</p>
     <div className="journey-minute-grid"><label className="fld">{draft.viaSchool?'Nhà → Trường':'Nhà → Sự kiện'} (phút)<input name="firstMinutes" aria-label={draft.viaSchool?"Nhà → Trường (phút)":"Nhà → Sự kiện (phút)"} aria-describedby={errors.firstMinutes?"journey-firstMinutes-error":undefined} className="input" type="number" min="0" max="720" step="1" value={draft.firstMinutes} onChange={e=>change('firstMinutes',e.target.value)} placeholder="Theo bản đồ / bạn ước lượng" aria-invalid={!!errors.firstMinutes}/>{error('firstMinutes')}</label>{draft.viaSchool&&<><label className="fld">Trường → Sự kiện (phút)<input name="secondMinutes" aria-label="Trường → Sự kiện (phút)" aria-describedby={errors.secondMinutes?"journey-secondMinutes-error":undefined} className="input" type="number" min="0" max="720" step="1" value={draft.secondMinutes} onChange={e=>change('secondMinutes',e.target.value)} placeholder="Theo bản đồ / bạn ước lượng" aria-invalid={!!errors.secondMinutes}/>{error('secondMinutes')}</label><label className="fld">Ở trường bao lâu? (phút)<input name="stayMinutes" aria-label="Ở trường bao lâu? (phút)" aria-describedby={errors.stayMinutes?"journey-stayMinutes-error":undefined} className="input" type="number" min="0" max="1440" step="1" value={draft.stayMinutes} onChange={e=>change('stayMinutes',e.target.value)} placeholder="0 nếu chỉ ghé qua" aria-invalid={!!errors.stayMinutes}/>{error('stayMinutes')}</label></>}<label className="fld">Đến sự kiện sớm (phút)<input name="bufferMinutes" aria-label="Đến sự kiện sớm (phút)" aria-describedby={errors.bufferMinutes?"journey-bufferMinutes-error":undefined} className="input" type="number" min="0" max="180" step="1" value={draft.bufferMinutes} onChange={e=>change('bufferMinutes',e.target.value)} aria-invalid={!!errors.bufferMinutes}/>{error('bufferMinutes')}</label></div>
    </section>
    <footer className="journey-submit"><button type="submit" className="btn btn-primary"><Route size={17}/>Lập hành trình<ArrowRight size={16}/></button><p>Tính lùi từ giờ bắt đầu; không thay đổi điểm hay lộ trình ĐRL.</p></footer>
   </form>
   <aside className="journey-plan-column">
    <section className="card journey-board" aria-label="Hành trình dự kiến" data-has-plan={!!plan} data-stale={stale}>
     <div className="journey-board-heading"><span className="journey-eyebrow">MỘT NGÀY, MỘT NHỊP ĐIỆU</span><span className="journey-board-pill">{draft.viaSchool?'3 điểm dừng':'2 điểm dừng'}</span></div>
     <h2>Đi có kế hoạch.<br/><em>Đến thật an tâm.</em></h2>
     <JourneyScene key={`scene-${plan?.version||'empty'}`} viaSchool={plan&&!stale?plan.viaSchool:draft.viaSchool} ready={!!plan&&!stale}/>
     <p className="journey-schematic-note">Sơ đồ điểm dừng, không phải tuyến đường hay khoảng cách trên bản đồ.</p>
     <div className="journey-result" key={`result-${plan?.version||0}`}>
      <div className="journey-departure" ref={resultRef} tabIndex={-1}><span>GIỜ RỜI ĐIỂM XUẤT PHÁT</span><strong>{plan?timeText(plan.departure):'—:—'}</strong><small>{plan?`${dateText(plan.departure)} · Giờ Việt Nam`:'Thêm thời gian di chuyển để lập lịch'}</small></div>
      {stale&&<p className="journey-inline-warning" role="status"><AlertTriangle size={15}/>Thông tin đã đổi. Bấm “Lập hành trình” để cập nhật giờ và các chặng.</p>}
      {plan?<><div className="journey-destination-card"><MapPin size={17}/><div><span>ĐIỂM HẸN CỦA BẠN</span><b>{plan.title}</b><p>{plan.venue}</p></div></div><ol className="journey-timeline" aria-label="Các mốc hành trình"><li><span className="journey-stop-dot"><House size={15}/></span><div><span>{timeText(plan.departure)}<small>{dateText(plan.departure)}</small></span><b>Rời điểm xuất phát</b><p>{modeLabel(plan.legs[0].mode)} · {plan.first} phút do bạn nhập</p></div></li>{plan.viaSchool&&<li><span className="journey-stop-dot"><GraduationCap size={15}/></span><div><span>{timeText(plan.schoolArrive)} – {timeText(plan.schoolLeave)}<small>{dateText(plan.schoolArrive)}{dateText(plan.schoolArrive)!==dateText(plan.schoolLeave)?` → ${dateText(plan.schoolLeave)}`:""}</small></span><b>{CAMPUSES[plan.campus]?.label||'Điểm trường đã chọn'}</b><p>Ở trường {plan.stay} phút · {modeLabel(plan.legs[1].mode)} {plan.second} phút</p></div></li>}<li><span className="journey-stop-dot"><MapPin size={15}/></span><div><span>{timeText(plan.arrive)}<small>{dateText(plan.arrive)}</small></span><b>Đến sự kiện</b><p>Đến sớm {plan.buffer} phút · bắt đầu {timeText(plan.start)}{dateText(plan.start)!==dateText(plan.arrive)?` (${dateText(plan.start)})`:""}</p></div></li></ol>
       <div className="journey-brief-metrics"><div><span>Di chuyển</span><b>{plan.totalTravel}<small> phút</small></b></div><div><span>Đến sớm</span><b>{plan.buffer}<small> phút</small></b></div></div>
       <p className="journey-source-note"><Info size={14}/>Thời lượng do bạn nhập, chưa gồm biến động giao thông. Không phải ETA do Google trả về.</p>
       {plan.warnings.map(w=><p className="journey-inline-warning" key={w}><AlertTriangle size={14}/>{w}</p>)}
       <div className={`journey-schedule-check ${conflicts.length?'has-conflict':''}`} aria-live="polite"><span>{conflicts.length?<AlertTriangle size={17}/>:<CalendarPlus size={17}/>}</span><div><b>{stale?'Cần lập lại để đối chiếu lịch':scheduleState==='loading'?'Đang đọc lịch đã lưu…':scheduleState==='error'?'Chưa kiểm tra được lịch':conflicts.length?`${conflicts.length} xung đột khi đang di chuyển`:schedule.length?'Chưa thấy chặng đi trùng lịch đã lưu':'Chưa có lịch để kiểm tra'}</b><p>{stale?'Các cảnh báo của phương án cũ chưa áp dụng cho thông tin mới.':scheduleState==='error'?'Bạn có thể xem và kiểm tra lại Thời khóa biểu.':schedule.length?'Chỉ đối chiếu chặng di chuyển với lịch đã lưu, không bảo đảm lịch thực tế đã đầy đủ.':'Nhập lịch học/cá nhân để có thêm căn cứ đối chiếu.'}</p>{conflicts.length>0&&<ul>{conflicts.map((c,i)=><li key={`${c.id}-${c.leg}-${i}`}>{c.title} · {c.from}–{c.to} · {c.label}</li>)}</ul>}<button type="button" className="journey-text-button" onClick={onOpenSchedule}>Xem thời khóa biểu<ArrowRight size={13}/></button></div></div>
       <div className="journey-result-actions"><MapLink url={plan.links.splitOnly?plan.legs[0].url:plan.links.full} allowed={mapsAllowed&&!stale} className="btn btn-primary"><Navigation size={16}/>{plan.links.splitOnly?'Mở chặng đầu':plan.viaSchool?'Mở cả hành trình':'Mở chỉ đường'}</MapLink>{plan.links.splitOnly&&<MapLink url={plan.legs[1]?.url} allowed={mapsAllowed&&!stale}><Navigation size={15}/>Chặng đến sự kiện</MapLink>}<button className="btn btn-ghost" type="button" onClick={download} disabled={stale}><CalendarPlus size={16}/>Tải nhắc lịch (.ics)</button><button className="btn btn-ghost" type="button" onClick={copy} disabled={stale}><ClipboardCheck size={16}/>Sao chép lịch trình</button></div>
       {plan.links.splitOnly&&<p className="journey-hint">Hành trình này cần mở từng chặng riêng (phương tiện khác nhau, đi công cộng hoặc liên kết ghép quá dài).</p>}
       {plan.viaSchool&&!plan.links.splitOnly&&<p className="journey-hint">Một số phiên bản bản đồ có thể bỏ qua điểm ghé. Kiểm tra có điểm trường; nếu thiếu, mở riêng từng chặng.</p>}
       <p className="journey-hint">Tệp lịch và nội dung sao chép không kèm địa chỉ nhà. Cần nhập tệp vào lịch và bật thông báo; chưa tự đặt báo thức trên thiết bị.</p>
      </>:<div className="journey-empty-plan"><Clock3 size={22}/><h3>Chưa cần vội.</h3><p>Chọn sự kiện, kiểm tra bản đồ và nhập số phút. Buddy sẽ giúp bạn tính lúc cần khởi hành.</p><button type="button" className="journey-text-button" onClick={onOpenWarehouse}>Khám phá hoạt động<ArrowRight size={14}/></button></div>}
     </div>
    </section>
    <section className="journey-privacy-card"><LockKeyhole size={20}/><div><h3>Riêng tư từ điểm xuất phát</h3><p>Mặc định chỉ dùng trong phiên. “Nhớ trên thiết bị” là lựa chọn của bạn, không đồng bộ với máy chủ. Trên máy dùng chung, hãy xóa địa chỉ khi xong.</p></div></section>
   </aside>
  </div>
 </div>;
}
