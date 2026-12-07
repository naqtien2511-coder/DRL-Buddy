/** Draft goal scenario. Never mutates the saved base score or adds warehouse totals. */
export function profileGoalForecast(p={},options=[],group4=null){
 const base=p.current_total_score===''||p.current_total_score==null?null:Number(p.current_total_score);
 const eligible=p.officer_role==='class_committee'&&['completed_well','completed_excellent'].includes(p.officer_assessment)&&p.officer_score_status==='not_included';
 let bonus=eligible?10:0;
 const known=group4!=null&&Number.isFinite(Number(group4));
 if(known)bonus=Math.min(bonus,Math.max(0,25-Number(group4)));
 let deductions=0;
 if(p.deduction_score_status==='not_included')for(const entry of p.deduction_entries||[]){
  const spec=options.find(s=>s.code===entry.code);if(!spec)continue;
  const rate=spec.variants?.find(v=>v.value===(entry.variant||'absent'))?.points??spec.points;
  deductions+=rate*entry.count;
 }
 return {base_score:base,score:base==null||!Number.isFinite(base)?null:Math.round(Math.min(100,base+bonus-deductions)*100)/100,
  officer_bonus:bonus,deductions,is_projected:eligible||deductions>0,group4_cap_known:known,
  officer_capped:eligible&&bonus<10,official:false};
}
