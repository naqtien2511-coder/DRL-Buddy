import {regulationPoints} from './regulationPoints.mjs';
export default function RegulationPoints({points}){
 const model=regulationPoints(points);
 return <div className={`regulation-points is-${model.kind}`}>
  {model.kind==='single'?<><strong>{model.value}</strong>{model.unit&&<span>{model.unit}</span>}</>:model.kind==='tiers'?<><dl className={`regulation-point-tiers ${model.rows.every(r=>/^(?:\d|từ \d)/u.test(r.label))?"is-numeric":""}`}>{model.rows.map((row,i)=><div key={i}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>{model.unit&&<p className="regulation-points-unit">{model.unit}</p>}</>:<p>{model.original}</p>}
 </div>;
}
