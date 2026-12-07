import { Info, CircleCheck, CircleHelp, Clock3, TriangleAlert, SlidersHorizontal } from 'lucide-react';
import AnimatedDisclosure from './AnimatedDisclosure.jsx';
import {formatCost as fmt,readableMinutes,routeCostSummary} from './routeCostSummary.mjs';

export default function RouteExplanation({explanation:e}){
 if(!e)return <p className="route-explanation-unavailable">Chạy tối ưu lại để xem giải thích.</p>;
 const model=routeCostSummary(e),Icon=model.chosen?CircleCheck:CircleHelp;
 return <AnimatedDisclosure className="route-explanation route-plain" summary={<><Info size={15}/><span>Vì sao gợi ý hoạt động này?</span></>}>
  <div className="route-readable-content">
   <div className={`route-verdict ${model.chosen?'is-good':'is-neutral'}`}><span className="route-verdict-icon"><Icon size={21}/></span><div><h4>{model.title}</h4><p>{model.description}</p></div></div>
   {model.reasons.length>0&&<ul className="route-reason-list">{model.reasons.map((r,i)=><li key={i}><span aria-hidden="true"/><div><b>{r.title}</b><p>{r.text}</p></div></li>)}</ul>}
   {!model.chosen&&model.known&&!model.reasons.length&&<p className="route-reason-missing">Máy chủ chưa trả lý do cụ thể, chưa thể kết luận do thời gian hay chi phí.</p>}
   {model.review&&<aside className="route-duration-review"><TriangleAlert size={18}/><div><b>Kiểm tra thời lượng: {readableMinutes(e.duration_minutes)}</b><p>{e.duration_basis==='declared_duration'?'Dữ liệu đang ghi thời lượng dài từ 24 giờ trở lên.':'Hệ thống đang lấy toàn bộ khoảng bắt đầu–kết thúc.'} Nếu sự kiện chỉ diễn ra vài buổi, cần xác nhận giờ từng buổi trước khi dựa vào chi phí này.</p></div></aside>}
   <div className="route-time-context"><Clock3 size={15}/><span>Đang tính <b>{readableMinutes(e.duration_minutes)}</b></span><span>Ngân sách <b>{readableMinutes(e.time_budget_minutes)}</b></span></div>
   <dl className="route-score-equation" aria-label="So sánh điểm với chi phí"><div><dt>Điểm dự kiến</dt><dd>{fmt(e.gross_score)}</dd></div><span aria-hidden="true">−</span><div><dt>Chi phí quy đổi</dt><dd>{fmt(e.cost_points)}</dd></div><span aria-hidden="true">=</span><div className={Number(e.net_value)<0?'is-negative':'is-positive'}><dt>Giá trị còn lại</dt><dd>{fmt(e.net_value)}</dd></div></dl>
   <p className="route-model-disclaimer"><Info size={14}/>Chỉ là phép so sánh trong mô hình, không trừ vào điểm ĐRL của bạn.</p>
   <AnimatedDisclosure className="route-formula-details" summary={<><SlidersHorizontal size={15}/><span>Xem cách tính chi phí</span></>}>
    <dl className="route-formula-rows">
     <div><dt>Thời gian sự kiện</dt><dd>{readableMinutes(e.duration_minutes)} <small>({fmt(e.duration_minutes)} phút)</small></dd></div>
     <div><dt>Di chuyển từ cơ sở chính</dt><dd>{fmt(e.travel_minutes)} phút</dd></div>
     <div><dt>Thời gian đệm</dt><dd>{fmt(e.buffer_minutes)} phút</dd></div>
     <div><dt>Tổng thời gian tính phí</dt><dd>{fmt(e.duration_minutes)} + {fmt(e.travel_minutes)} + {fmt(e.buffer_minutes)} = {fmt(e.time_cost_minutes)} phút</dd></div>
     <div><dt>Chi phí thời gian</dt><dd>{fmt(e.lambda_time)} × {fmt(e.time_cost_minutes)} = <b>{fmt(e.time_points)}</b></dd></div>
     <div><dt>Chi phí di chuyển</dt><dd>{fmt(e.lambda_distance)} × {fmt(e.travel_minutes)} = <b>{fmt(e.distance_points)}</b></dd></div>
     <div><dt>Chi phí công sức</dt><dd>{fmt(e.lambda_difficulty)} × {fmt(e.difficulty)} = <b>{fmt(e.difficulty_points)}</b></dd></div>
     <div className="route-formula-total"><dt>Tổng chi phí</dt><dd>{fmt(e.time_points)} + {fmt(e.distance_points)} + {fmt(e.difficulty_points)} = <b>{fmt(e.cost_points)}</b></dd></div>
    </dl>
    <p className="route-formula-note">GROSS = điểm dự kiến. NET = điểm dự kiến − chi phí. Trọng số thời gian/di chuyển tính theo điểm/phút; công sức theo điểm/đơn vị. Thời gian đã gồm di chuyển, nên trọng số di chuyển là khoản đánh đổi bổ sung. Có thể đổi trọng số ở thiết lập nâng cao.</p>
   </AnimatedDisclosure>
  </div>
 </AnimatedDisclosure>;
}
