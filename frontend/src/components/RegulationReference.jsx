const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();

export default function RegulationReference({regulation:r,query='',group=''}) {
  const match=rule=>normalize([rule.code,rule.title,rule.points,rule.note].join(' ')).includes(normalize(query));
  const groups=r.groups.map(g=>({...g,rules:g.rules.filter(match)})).filter(g=>g.rules.length&&(!group||g.category===group));
  const deductions=group?[]:r.deductions.filter(match);
  const rows=rules=><ul className="regulation-rules">{rules.map(rule=><li key={rule.code}><div className="flex flex-wrap items-start gap-2"><b className="regulation-rule-code">{rule.code}</b><h4 className="min-w-0 flex-1 font-semibold text-ink">{rule.title}</h4>{rule.amended_2023&&<span className="badge b-verified">Sửa đổi 2023</span>}</div><p className="mt-2 font-semibold text-ink">{rule.points}</p>{rule.note&&<p className="mt-1 text-muted">{rule.note}</p>}</li>)}</ul>;
  return <section className="card studio-panel regulation-reference" aria-label="Quy chế chính thức 2020 và sửa đổi 2023">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="studio-list-title">Tra cứu quy chế 2020 + sửa đổi 2023</h2><p className="mt-2 text-xs text-muted">QĐ 1028 (04/09/2020) · QĐ 2739 (12/12/2023)</p></div><a className="btn btn-ghost" href={r.source_url} target="_blank" rel="noreferrer">Mở PDF gốc ↗</a></div>
    <p className="mt-4 text-sm font-semibold text-ink">5 nhóm: 30 / 20 / 25 / 25 / 30 điểm · tổng tối đa 100</p>
    <p className="mt-2 text-xs leading-relaxed text-muted">Bản tóm lược để tra cứu, không phải văn bản thay thế quy chế. Không tự cộng điểm tuân thủ hoặc thành tích khi chưa có căn cứ. Bộ lọc tìm cả mã mục (ví dụ 4.7), điều kiện và mức điểm.</p>
    <div className="mt-4 space-y-3">{groups.map(g=><details key={g.code} className="regulation-group" open={query?true:undefined}><summary><span>{g.code.replace('TC_','Nhóm ')} · {g.name}</span><b>{g.max_score}đ</b></summary>{rows(g.rules)}</details>)}
    {deductions.length>0&&<details className="regulation-group" open={query?true:undefined}><summary><span>Điểm trừ</span><b>Không giới hạn</b></summary>{rows(deductions)}</details>}
    {!groups.length&&!deductions.length&&<p className="text-sm text-muted" role="status">Không có mục quy chế phù hợp bộ lọc.</p>}</div>
    <details className="account-form-help mt-4"><summary>Xếp loại & lưu ý áp dụng</summary><p className="text-xs">{r.classifications.map(c=>`${c.label}: ${c.min===null?'dưới 35':`từ ${c.min}`} điểm`).join(' · ')}</p><ul className="mt-3 space-y-2 text-xs text-muted">{r.notes.map(note=><li key={note}>{note}</li>)}</ul></details>
  </section>;
}
