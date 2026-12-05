export default function CollectionProgress({job,done=false,compact=false}){
 if(!job?.total)return null;
 const percent=Math.max(0,Math.min(100,100*(job.completed||0)/job.total));
 return <div className={`collection-progress ${done?'is-done':''} ${compact?'is-compact':''}`}>
  {!compact&&<div className="collection-progress-caption"><span>Tiến độ nguồn</span><strong>{job.completed||0}/{job.total} nguồn</strong></div>}
  {!compact&&<progress max={job.total} value={job.completed||0} aria-label="Tiến độ tự thu thập"/>}
  <div className="collection-swim-lane" aria-hidden="true"><span key={job.id} className="collection-swimmer" style={{left:`${done?100:percent}%`}}>
   <svg viewBox="0 0 64 48" className="collection-whale"><path d="M15 27C7 28 2 22 4 15c6 0 10 3 12 8 5-12 29-16 39-3 13 19-21 34-35 18-3-4-5-7-5-11Z" fill="#38bdf8"/><path d="M20 32c10 8 27 8 37-6-2 20-30 23-37 6Z" fill="#cffafe"/><path className="collection-whale-fin" d="M30 30c-5 1-9 7-6 12 7-1 12-6 10-10Z" fill="#0ea5e9"/><circle cx="47" cy="21" r="2" fill="#083344"/><path d="M45 28q4 3 8-1M35 12V5m0 3q-5-6-9-3m9 3q5-7 9-4" fill="none" stroke="#083344" strokeWidth="1.6" strokeLinecap="round"/></svg>
  </span></div>
 </div>;
}
