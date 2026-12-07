/** Same units/defaults as drl.config.COST_PARAMS_DEFAULT (covered by parity test). */
export const PLAN_DEFAULTS={time_budget_minutes:1200,effort_budget:40,lambda_time:.01,lambda_distance:.02,lambda_difficulty:.3,buffer_minutes:15,home_campus:'NVC',include_past:false};
export function planView(result,basis='net'){
 const route=basis==='net'?(result?.net_selection?.activities||[]):(result?.route||[]);
 const finite=value=>typeof value==='number'&&Number.isFinite(value);
 const sum=values=>values.every(finite)?Math.round(values.reduce((a,b)=>a+b,0)*100)/100:null;
 return {route,count:route.length,
  maxScore:sum(route.map(a=>a.score_max??a.scoring?.max??a.expected_score)),
  time:sum(route.map(a=>a.time_cost??a.explanation?.time_cost_minutes)),
  excluded:(result?.excluded_conflicts||[]).length,
 };
}
