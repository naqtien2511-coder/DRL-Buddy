import {useEffect,useId,useRef,useState} from 'react';
import {api} from '../services/api.js';
import {semesterGoal} from './dashboardPulse.mjs';
import WeeklyCartoonIcon from './WeeklyCartoonIcon.jsx';

/** Explicit, target-only save. Current/forecast scores are never changed. */
export default function QuickSemesterGoal({profile={},isGuest,onSaved,onOpenAccount}){
 profile=profile??{};
 const goal=semesterGoal(profile),id=useId();
 const [editing,setEditing]=useState(false),[value,setValue]=useState(''),[error,setError]=useState(''),[saving,setSaving]=useState(false),[status,setStatus]=useState('');
 const trigger=useRef(null),input=useRef(null),snapshot=useRef(null),busy=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{if(editing){input.current?.focus();input.current?.select();}else trigger.current?.isConnected&&status&&trigger.current.focus({preventScroll:true});},[editing]);
 const open=()=>{snapshot.current={...profile};setValue(goal.target===null?'':String(goal.target));setError('');setStatus('');setEditing(true);};
 const close=()=>{if(busy.current)return;setEditing(false);setStatus('Đã hủy chỉnh sửa mục tiêu.');requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));};
 const save=async event=>{
  event.preventDefault();if(busy.current)return;
  const target=Number(value),old=snapshot.current;
  if(value.trim()===''||!Number.isFinite(target)||target<=0||target>100){setError('Nhập mục tiêu lớn hơn 0 và không quá 100 điểm.');input.current?.focus();return;}
  if(!old?.student_id||!old?.semester){setError('Bạn cần bổ sung MSSV và học kỳ trong hồ sơ một lần trước khi lưu mục tiêu.');return;}
  if(profile.student_id!==old.student_id||profile.semester!==old.semester){setError('Hồ sơ hoặc học kỳ vừa thay đổi. Hãy hủy và mở lại ô mục tiêu.');return;}
  busy.current=true;setSaving(true);setError('');
  try{
   const result=await api.patch('/profile/target',{student_id:old.student_id,semester:old.semester,target_score:target});
   if(!result?.profile||result.profile.target_score!==target)throw new Error('Chưa xác nhận được mục tiêu đã lưu. Vui lòng thử lại.');
   if(alive.current){onSaved?.(result.profile);setEditing(false);setStatus('Đã lưu mục tiêu kỳ này.');requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));}
  }catch(e){if(alive.current)setError(e.message||'Chưa lưu được mục tiêu. Vui lòng thử lại.');}
  finally{busy.current=false;if(alive.current)setSaving(false);}
 };
 const fmt=n=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n);
 return <div className={`weekly-pulse-goal ${editing?'is-editing':''}`}>
  <WeeklyCartoonIcon kind="goal"/>
  <div className="pulse-metric-copy"><span>Mục tiêu kỳ này: </span>
   {!editing?<button ref={trigger} type="button" className="pulse-goal-trigger" onClick={open} aria-label="Chỉnh mục tiêu kỳ này" aria-expanded={false}><strong>{goal.target===null?'Chưa đặt':`${goal.current===null?'—':fmt(goal.current)}/${fmt(goal.target)}đ`}</strong><svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 4L16 8M4 16L5 11L13 3C15 1 19 5 17 7L9 15Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></button>:
    <form className="pulse-goal-form" onSubmit={save} noValidate aria-label="Điều chỉnh mục tiêu kỳ này" aria-busy={saving} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}}}>
     <label className="sr-only" htmlFor={id}>Điểm mục tiêu kỳ này</label>
     <div className="pulse-goal-controls"><input ref={input} id={id} type="number" inputMode="decimal" min="0.01" max="100" step="any" placeholder="90" value={value} onChange={e=>{setValue(e.target.value);setError('');}} disabled={saving} aria-invalid={!!error} aria-describedby={error?`${id}-error`:`${id}-note`}/><span>điểm</span><button type="submit" disabled={saving}>{saving?'Đang lưu…':'Lưu'}</button><button type="button" onClick={close} disabled={saving}>Hủy</button></div>
     <small id={`${id}-note`}>{isGuest?'Mục tiêu lưu cho phiên khách; chưa gắn với tài khoản.':'Chỉ đổi mục tiêu, không đổi điểm hiện tại.'}</small>
     {error&&<p id={`${id}-error`} role="alert">{error}{(!snapshot.current?.student_id||!snapshot.current?.semester)&&<button type="button" onClick={onOpenAccount}>Mở hồ sơ</button>}</p>}
    </form>}
   <span className="sr-only" role="status">{status}</span>
  </div>
 </div>;
}
