import { useEffect, useRef, useState } from 'react';
import { Check, Trophy, TrendingDown } from 'lucide-react';
const fmt=value=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(value);
const percentage=(score,target)=>Math.max(0,Math.min(score>=target?100:99,Math.round(score/Math.max(1,target)*100)));

export default function ScoreCompletion({score,target,baseScore=score,adjustments={}}){
 const known=score!=null&&Number.isFinite(Number(score)),value=known?Number(score):0;
 const percent=percentage(value,target);
 const initial=baseScore==null?value:Number(baseScore);
 const current=useRef({value:initial,percent:percentage(initial,target)});
 const [display,setDisplay]=useState(current.current),[change,setChange]=useState(null);
 const [ghost,setGhost]=useState(null);
 const sequence=useRef(0);
 useEffect(()=>{
  let frame,timer;let stopped=false;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const off=()=>{try{return JSON.parse(localStorage.getItem('drl_settings')||'{}').pageAnim===false;}catch{return false;}};
  const from={...current.current},delta=Math.round((value-from.value)*100)/100;
  const stop=()=>{stopped=true;cancelAnimationFrame(frame);clearTimeout(timer);current.current={value,percent};setDisplay(current.current);setChange(null);setGhost(null);};
  if(media.matches||off()||!known){stop();return;}
  setChange(null);setGhost(null);
  if(Math.abs(delta)>.001){
   const id=++sequence.current;setChange({id,delta});
   setGhost(delta<0?{left:percent,width:Math.max(0,from.percent-percent)}:null);
   timer=setTimeout(()=>{setChange(null);setGhost(null);},1300);
  }
  const start=performance.now(),duration=delta<0?900:650;
  const tick=now=>{
   if(stopped)return;
   const t=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-t,3);
   current.current={value:from.value+(value-from.value)*ease,percent:from.percent+(percent-from.percent)*ease};
   setDisplay(current.current);if(t<1)frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  const setting=()=>{if(off())stop();};
  media.addEventListener('change',stop);window.addEventListener('settings:changed',setting);window.addEventListener('storage',setting);
  return()=>{stopped=true;cancelAnimationFrame(frame);clearTimeout(timer);media.removeEventListener('change',stop);window.removeEventListener('settings:changed',setting);window.removeEventListener('storage',setting);};
 },[value,percent,known]);
 const complete=known&&value>=target;
 return <section className={`score-completion mt-4 ${complete?'is-complete':''} ${change?.delta<0?'is-score-loss':change?.delta>0?'is-score-gain':''}`} data-goal-score={known?value:''} aria-label="Tiến độ mục tiêu điểm rèn luyện">
  <div className="score-heading"><h3>{adjustments.is_projected?'Mục tiêu · dự kiến':'Mục tiêu ĐRL'}</h3><span className="score-numbers"><strong>{known?fmt(Math.round(display.value*100)/100):'—'}</strong><span> / {target} điểm</span></span>{change&&<span key={change.id} className={`score-change ${change.delta<0?'is-negative':'is-positive'}`} aria-hidden="true">{change.delta>0?'+':'−'}{fmt(Math.abs(change.delta))}đ</span>}</div>
  <div className="score-track" role="progressbar" aria-label="Hoàn thành mục tiêu điểm" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={known?`${adjustments.is_projected?'Dự kiến ':''}${value} trên ${target} điểm; điểm gốc ${baseScore??'chưa có'}`:'Chưa có điểm gốc để tính mục tiêu'}>
   {ghost&&<div className="score-loss-trail" key={change?.id} style={{left:`${ghost.left}%`,width:`${ghost.width}%`}} aria-hidden="true"/>}
   <div className="score-fill" style={{width:`${display.percent}%`}}><i aria-hidden="true"/></div>
  </div>
  {adjustments.is_projected&&<div className="goal-adjustment-breakdown"><span>Gốc {baseScore==null?'—':fmt(baseScore)}đ</span>{adjustments.officer_bonus>0&&<b className="is-credit">+{fmt(adjustments.officer_bonus)} cán bộ</b>}{adjustments.deductions>0&&<b className="is-debit">−{fmt(adjustments.deductions)} điểm trừ</b>}</div>}
  <p className="score-caption">{!known?<span>Nhập điểm hiện tại để xem dự kiến.</span>:change?.delta<0?<><TrendingDown size={14}/><span>Đã cập nhật mức điểm · còn {fmt(Math.max(0,target-value))}đ đến mục tiêu.</span></>:complete?<><Check size={15} strokeWidth={3}/><span>{adjustments.is_projected?'Dự kiến đạt mục tiêu':'Mục tiêu đã hoàn thành'}</span></>:<><Trophy size={13} className="score-caption-icon"/><span>Còn {fmt(Math.max(0,Math.round((target-value)*100)/100))} điểm nữa, cố lên!</span></>}</p>
  {adjustments.is_projected&&<p className="goal-projection-note">Tạm tính từ khai báo, không sửa điểm gốc.{adjustments.officer_capped?' Đã áp trần nhóm 4.':adjustments.officer_bonus>0&&!adjustments.group4_cap_known?' Khoản cán bộ còn phụ thuộc trần nhóm 4.':''}</p>}
 </section>;
}
