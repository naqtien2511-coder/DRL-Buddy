import { Users, CircleMinus, ShieldCheck, Check } from 'lucide-react';
import AnimatedDisclosure from './AnimatedDisclosure.jsx';

function ScoreStatus({value,onChange,label}) {
  return <label className="fld adjustment-status"><span>{label}</span><select className="input" aria-label={label==='Điểm cán bộ đã được tính chưa?'?'Trạng thái điểm cán bộ':'Trạng thái điểm trừ'} value={value} onChange={e=>onChange(e.target.value)}><option value="unknown">Chưa rõ — chưa áp dụng</option><option value="included">Đã tính — không tính lại</option><option value="not_included">Tôi xác nhận chưa được tính</option></select></label>;
}

export default function ProfileAdjustments({value:f,onChange:setF,deductionOptions=[]}) {
  const eligible=f.officer_role==='class_committee'&&['completed_well','completed_excellent'].includes(f.officer_assessment);
  const officer=eligible&&f.officer_score_status==='not_included';
  const entries=f.deduction_entries||[];
  const total=entries.reduce((sum,e)=>{const rule=deductionOptions.find(r=>r.code===e.code);return sum+(rule?(rule.variants?.find(v=>v.value===e.variant)?.points??rule.points)*e.count:0);},0);
  const editOfficer=(key,value)=>setF(x=>({...x,[key]:value,officer_score_status:key==='officer_role'?'unknown':x.officer_score_status==='not_included'?'not_included':'unknown',...(key==='officer_role'?{officer_assessment:'not_assessed'}:{})}));
  const editEntry=(code,patch)=>setF(x=>({...x,deduction_score_status:x.deduction_score_status==='not_included'?'not_included':'unknown',deduction_entries:x.deduction_entries.map(e=>e.code===code?{...e,...patch}:e)}));
  const toggle=code=>setF(x=>({...x,deduction_score_status:x.deduction_score_status==='not_included'?'not_included':'unknown',deduction_entries:x.deduction_entries.some(e=>e.code===code)?x.deduction_entries.filter(e=>e.code!==code):[...x.deduction_entries,{code,count:1,variant:'absent'}]}));
  return <div className="profile-adjustments">
    <div className="adjustments-eyebrow"><ShieldCheck size={13}/><span>Khai báo thêm</span><small>Tùy chọn</small></div>
    <AnimatedDisclosure className="adjustment-card officer-declaration" data-testid="officer-declaration" summary={<><span className="adjustment-icon"><Users size={18}/></span><span className="adjustment-heading"><b>Công tác cán bộ lớp</b><small>Nhóm 4 · mục 4.7</small></span><span className={`adjustment-pill ${officer?'is-active':''}`}>{officer?'+10đ':'+10đ tối đa'}</span></>}>
      <p className="adjustment-semester">Học kỳ <b>{f.semester||'đang nhập'}</b> · tự khai</p>
      <div className="adjustment-fields">
        <label className="fld"><span>Vai trò</span><select className="input" aria-label="Vai trò cán bộ" value={f.officer_role} onChange={e=>editOfficer('officer_role',e.target.value)}><option value="none">Không giữ chức vụ</option><option value="class_committee">Ban cán sự lớp</option><option value="union_association">Cán bộ Đoàn / Hội</option><option value="other">Vai trò khác</option></select></label>
        {f.officer_role==='class_committee'&&<label className="fld adjustment-reveal"><span>Kết quả tại kỳ đánh giá</span><select className="input" aria-label="Đánh giá cán bộ lớp" value={f.officer_assessment} onChange={e=>editOfficer('officer_assessment',e.target.value)}><option value="not_assessed">Chưa đánh giá / chưa đến kỳ</option><option value="completed_well">Hoàn thành tốt</option><option value="completed_excellent">Hoàn thành xuất sắc</option><option value="not_completed">Chưa đạt mức tốt</option></select></label>}
        {eligible&&<ScoreStatus label="Điểm cán bộ đã được tính chưa?" value={f.officer_score_status} onChange={value=>setF(x=>({...x,officer_score_status:value}))}/>}
      </div>
      <div className={`adjustment-result officer-forecast-note ${officer?'is-applied':''}`} role="status"><Check size={15}/><span>{officer?'Dự kiến +10 điểm nhóm 4 · chờ trường xác nhận.':f.officer_score_status==='included'?'Đã có trong dữ liệu, không cộng lại.':f.officer_role==='class_committee'?'Chưa cộng điểm. Cần hoàn thành tốt tại kỳ đánh giá.':f.officer_role==='none'?'Chỉ áp dụng cho Ban cán sự lớp đủ điều kiện.':'Vai trò này không tự được +10 ở mục 4.7.'}</span></div>
    </AnimatedDisclosure>
    <AnimatedDisclosure className="adjustment-card deduction-declaration" data-testid="deduction-declaration" summary={<><span className="adjustment-icon"><CircleMinus size={18}/></span><span className="adjustment-heading"><b>Điểm trừ</b><small>{entries.length?`${entries.length} mục · ${f.deduction_score_status==='not_included'?'dự kiến':f.deduction_score_status==='included'?'đã tính':'chờ xác nhận'}`:'Vi phạm & kỷ luật'}</small></span><span className={`adjustment-pill ${total?'is-active':''}`}>{total?`−${total}đ`:'Chưa khai'}</span></>}>
      <p className="adjustment-semester">Chọn mục phát sinh trong <b>{f.semester||'học kỳ này'}</b>.</p>
      <div className="deduction-picker">{deductionOptions.map(rule=>{
        const entry=entries.find(e=>e.code===rule.code),rate=rule.variants?.find(v=>v.value===entry?.variant)?.points??rule.points;
        return <div className={`deduction-choice ${entry?'is-selected':''}`} key={rule.code}>
          <label className="deduction-choice-label"><input type="checkbox" checked={!!entry} onChange={()=>toggle(rule.code)} aria-label={`Chọn điểm trừ ${rule.code}`}/><span className="deduction-choice-copy"><b><small>{rule.code}</small>{rule.title}</b><span>−{rate}đ / {rule.unit}</span></span></label>
          {entry&&<div className="deduction-choice-controls adjustment-reveal">
            {rule.variants&&<label className="fld"><span>Trường hợp</span><select className="input" aria-label={`Trường hợp ${rule.code}`} value={entry.variant} onChange={e=>editEntry(rule.code,{variant:e.target.value})}>{rule.variants.map(v=><option key={v.value} value={v.value}>{v.label} (−{v.points}đ)</option>)}</select></label>}
            {rule.max_count>1?<label className="deduction-counter"><span>Số {rule.unit}</span><div><button type="button" aria-label={`Giảm số lần ${rule.code}`} disabled={entry.count<=1} onClick={()=>editEntry(rule.code,{count:entry.count-1})}>−</button><input aria-label={`Số lần ${rule.code}`} type="number" min="1" max={rule.max_count} value={entry.count} onChange={e=>{const count=Number(e.target.value);if(Number.isInteger(count)&&count>=1&&count<=rule.max_count)editEntry(rule.code,{count});}}/><button type="button" aria-label={`Tăng số lần ${rule.code}`} disabled={entry.count>=rule.max_count} onClick={()=>editEntry(rule.code,{count:entry.count+1})}>+</button></div></label>:<p className="deduction-once">Tính một lần / học kỳ</p>}
            <b className="deduction-line-total">−{rate*entry.count}đ</b>
          </div>}
        </div>;
      })}</div>
      {entries.length>0&&<><ScoreStatus label="Điểm trừ đã có trong dữ liệu chưa?" value={f.deduction_score_status} onChange={value=>setF(x=>({...x,deduction_score_status:value}))}/><div className="adjustment-result" role="status">{f.deduction_score_status==='not_included'?`Sau khi lưu: trừ ${total}đ vào dự kiến.`:f.deduction_score_status==='included'?'Đã tính trong dữ liệu, không trừ lại.':'Chưa trừ — cần xác nhận để tránh tính trùng.'}</div></>}
      {entries.some(e=>['6.5','6.6'].includes(e.code))&&<p className="adjustment-caution">Kỷ luật còn giới hạn xếp loại. Đình chỉ / buộc thôi học: không đánh giá; đối chiếu quyết định của trường.</p>}
    </AnimatedDisclosure>
    <p className="adjustments-footnote">Chỉ đổi dự kiến, không sửa điểm đã đồng bộ. Nhập điểm mới cần xác nhận lại.</p>
  </div>;
}
