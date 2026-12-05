/** Inspect, never repair or fabricate, the server's per-criterion allocation. */
export function forecastAllocation(rows, total){
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const groups=new Map();let sum=0,known=true;
 rows.forEach((row,index)=>{
  if(!valid(row.n_activities)){known=false;return;}
  sum+=row.n_activities;
  if(!row.n_activities)return;
  const code=String(row.criterion_code||'CHƯA_RÕ');
  const item=groups.get(code)||{code,count:0,index};item.count+=row.n_activities;groups.set(code,item);
 });
 return {groups:[...groups.values()],sum,consistent:known&&valid(total)?sum===total:null};
}
