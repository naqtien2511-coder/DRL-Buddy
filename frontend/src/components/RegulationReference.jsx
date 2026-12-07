import { BookOpen, ShieldCheck, HeartHandshake, Users, Trophy, CircleMinus, FileCheck2, ArrowUpRight } from 'lucide-react';
import RegulationPoints from './RegulationPoints.jsx';
import AnimatedDisclosure from './AnimatedDisclosure.jsx';
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
const icons=[BookOpen,ShieldCheck,HeartHandshake,Users,Trophy];
const tones=['#38bdf8','#a78bfa','#34d399','#fbbf24','#f472b6'];

export default function RegulationReference({regulation:r,items=[],query='',group=''}) {
  const match=value=>normalize(value).includes(normalize(query));
  const matchRule=rule=>match([rule.code,rule.title,rule.points,rule.note].join(' '));
  const groups=r.groups.map((g,index)=>{
    const stored=items.find(c=>c.code===g.code);
    const matched=match([g.code,g.name,stored?.name,stored?.evidence_required,stored?.rule_reference].join(' '));
    return {...g,index,stored,rules:matched?g.rules:g.rules.filter(matchRule),visible:matched||g.rules.some(matchRule)};
  }).filter(g=>g.visible&&(!group||group===g.code||group===g.category));
  const deductions=(!group||group==='deductions')?r.deductions.filter(matchRule):[];
  const custom=items.filter(c=>!r.groups.some(g=>g.code===c.code)&&(!group||group===c.code)&&match([c.code,c.name,c.evidence_required,c.rule_reference].join(' ')));
  const rows=rules=><ul className="regulation-rules">{rules.map(rule=><li key={rule.code} data-rule-code={rule.code} className="regulation-split-row"><div className="regulation-rule-copy"><div className="regulation-rule-heading"><b className="regulation-rule-code">{rule.code}</b><h4>{rule.title}</h4>{rule.amended_2023&&<span className="regulation-amendment">2023</span>}</div>{rule.note&&<p className="regulation-rule-note">{rule.note}</p>}</div><RegulationPoints points={rule.points}/></li>)}</ul>;
  return <section className="card studio-panel regulation-reference unified-regulation" aria-label="Quy chế chính thức 2020 và sửa đổi 2023">
    <header className="regulation-heading"><div><span className="regulation-eyebrow">Quy chế HCMUS</span><h2 className="studio-list-title">Tiêu chí & điểm rèn luyện</h2><p>QĐ 1028/2020 · sửa đổi 2739/2023</p></div>{r.source_url&&<a className="btn btn-ghost" href={r.source_url} target="_blank" rel="noreferrer">PDF gốc <ArrowUpRight size={14}/></a>}</header>
    <div className="regulation-cap-note"><span>5 nhóm nội dung</span><b>Tổng tối đa 100đ</b></div>
    <p className="regulation-intro">Mở từng nhóm để xem mức điểm, điều kiện và minh chứng.</p>
    <div className="regulation-catalog">{groups.map(g=>{
      const Icon=icons[g.index%icons.length];
      return <AnimatedDisclosure key={g.code} className="regulation-group" forceOpen={!!query} style={{'--rule-tone':tones[g.index%tones.length]}} summary={<><span className="regulation-group-icon"><Icon size={19}/></span><span className="regulation-group-title"><small data-criterion={g.code}>{g.code} · Nhóm {g.index+1}</small><b>{g.name}</b></span><span className="regulation-group-cap"><b>{g.max_score}đ</b><small>tối đa</small></span></>}>
        {rows(g.rules)}
        <div className="regulation-evidence"><FileCheck2 size={15}/><div><b>Minh chứng & tham chiếu</b><p>{g.stored?.evidence_required||g.evidence_required||'Theo điều kiện của từng mục.'}</p><p>{g.rule_reference}</p>{g.stored&&g.stored.name!==g.name&&<p>Danh mục đã nhập: {g.stored.name} · trần đã lưu {g.stored.max_score}đ. Bản tra cứu dùng trần PDF.</p>}</div></div>
      </AnimatedDisclosure>;
    })}
    {deductions.length>0&&<AnimatedDisclosure className="regulation-group regulation-deductions" forceOpen={!!query} summary={<><span className="regulation-group-icon"><CircleMinus size={19}/></span><span className="regulation-group-title"><small>Mục 6.1–6.7</small><b>Điểm trừ</b></span><span className="regulation-group-cap"><b>− điểm</b><small>không giới hạn</small></span></>}>{rows(deductions)}<p className="regulation-evidence">Bạn có thể tự khai các mục này trong Tài khoản → Hồ sơ. Chỉ áp dụng vào dự kiến sau khi xác nhận chưa được tính.</p></AnimatedDisclosure>}
    {custom.map(c=><AnimatedDisclosure key={c.code} className="regulation-group" forceOpen={!!query} summary={<><span className="regulation-group-title"><small>{c.code} · Danh mục riêng</small><b>{c.name}</b></span><span className="regulation-group-cap"><b>{c.max_score}đ</b></span></>}><div className="regulation-evidence"><p>{c.evidence_required||'Chưa có yêu cầu minh chứng.'}</p><p>{c.rule_reference}</p></div></AnimatedDisclosure>)}
    {!groups.length&&!deductions.length&&!custom.length&&<p className="regulation-no-results" role="status">Không có mục phù hợp. Thử mã 4.7, 6.1 hoặc từ khóa khác.</p>}</div>
    <AnimatedDisclosure className="regulation-notes" summary={<b>Xếp loại & lưu ý</b>}><p className="text-xs leading-relaxed">{r.classifications.map(c=>`${c.label}: ${c.min===null?'dưới 35':`từ ${c.min}`}đ`).join(' · ')}</p><ul className="mt-3 space-y-2 text-xs text-muted">{r.notes.map(note=><li key={note}>{note}</li>)}</ul><p className="mt-3 text-xs text-muted">Bản tóm lược hỗ trợ tra cứu, không thay thế PDF gốc.</p></AnimatedDisclosure>
  </section>;
}
