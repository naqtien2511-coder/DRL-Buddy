export const amount=value=>value!=null&&value!==''&&Number.isFinite(Number(value))?Number(value):null;
export const formatCost=value=>amount(value)==null?'Chưa rõ':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(Number(value));
export function readableMinutes(value){
 const n=amount(value);if(n==null||n<0)return 'Chưa rõ';
 if(n<60)return `${formatCost(n)} phút`;
 const h=Math.floor(n/60),m=Math.round((n-h*60)*100)/100;
 return `${formatCost(h)} giờ${m?` ${formatCost(m)} phút`:''}`;
}
export function routeCostSummary(e={}){
 const chosen=e.net_selected===true,known=typeof e.net_selected==='boolean';
 const reasons=(e.net_rejection_reasons||[]).map(reason=>{
  if(/ngân sách thời gian/i.test(reason))return {title:'Vượt thời gian cho phép',text:'Kế hoạch không còn đủ ngân sách thời gian cho hoạt động này.'};
  if(/ngân sách công sức/i.test(reason))return {title:'Vượt mức công sức',text:'Tổng công sức sẽ vượt giới hạn bạn đặt.'};
  if(/giá trị ròng|net.*[≤<]/i.test(reason))return {title:'Chi phí lớn hơn hoặc bằng điểm',text:'Điểm dự kiến chưa bù được thời gian, di chuyển và công sức theo trọng số hiện tại.'};
  if(/trùng giờ|di chuyển|đệm/i.test(reason))return {title:'Chưa xếp được lịch',text:'Trùng giờ hoặc không đủ thời gian di chuyển/đệm giữa các hoạt động.'};
  return {title:'Chưa thỏa điều kiện',text:String(reason).replace(/TC_(\d+)/g,'Phần $1')};
 });
 return {chosen,known,reasons,review:e.duration_needs_review===true||(amount(e.duration_minutes)??0)>=1440,
  title:chosen?'Phù hợp phương án vừa ngân sách':known?'Chưa phù hợp phương án vừa ngân sách':'Chưa có kết luận theo chi phí',
  description:chosen?'Được chọn sau khi cân nhắc lịch, ngân sách và điểm sau chi phí.':known?'Vẫn có thể xuất hiện ở phương án ưu tiên điểm, nhưng không được chọn khi cân nhắc chi phí.':'Chạy tối ưu lại để lấy kết quả kiểm tra ngân sách.',
 };
}
