import { Info } from "lucide-react";

const fmt = value => value == null || !Number.isFinite(Number(value)) ? "Chưa rõ" : new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 }).format(Number(value));

export default function RouteExplanation({ explanation: e }) {
  if (!e) return <div className="route-explanation-unavailable">Chưa có dữ liệu giải thích chi phí. Hãy chạy tối ưu lại để cập nhật.</div>;
  return <details className="route-explanation">
    <summary><Info size={15} aria-hidden="true" />Vì sao gợi ý hoạt động này?</summary>
    <div className="route-explanation-body">
      <div className="route-explanation-reason">{e.reason}</div>
      <div className={`route-selection-note ${e.net_selected ? "is-selected" : "is-caution"}`}>
        <strong>{e.net_selected ? "Cũng được chọn theo NET" : "Không được chọn trong tập tối ưu chi phí (NET)"}</strong>
        {e.net_rejection_reasons?.length > 0 && <ul>{e.net_rejection_reasons.map((reason, index) => <li key={index}>{reason.replace(/TC_(\d+)/g, "Tiêu chí $1")}</li>)}</ul>}
        {!e.net_selected && !e.net_rejection_reasons?.length && <div>Máy chủ chưa trả lý do loại cụ thể; không thể kết luận hoạt động đáp ứng ngân sách NET.</div>}
      </div>
      <dl className="route-cost-grid">
        <div><dt>Điểm dự kiến (GROSS)</dt><dd>{fmt(e.gross_score)}</dd></div>
        <div><dt>Tổng chi phí quy đổi</dt><dd>{fmt(e.cost_points)}</dd></div>
        <div><dt>Giá trị ròng (NET)</dt><dd>{fmt(e.net_value)}</dd></div>
      </dl>
      <div className="route-cost-formula">NET = {fmt(e.gross_score)} − {fmt(e.cost_points)} = <strong>{fmt(e.net_value)}</strong></div>
      {Number(e.net_value) <= 0 && <div className="route-cost-warning">Với trọng số đang dùng, chi phí quy đổi bằng hoặc lớn hơn điểm dự kiến. Đây không phải lựa chọn có lợi theo mục tiêu NET, dù vẫn xuất hiện trong lộ trình ưu tiên điểm.</div>}
      <dl className="route-cost-breakdown">
        <div><dt>Thời gian tham gia</dt><dd>{fmt(e.duration_minutes)} phút</dd></div>
        <div><dt>Di chuyển từ cơ sở chính</dt><dd>{fmt(e.travel_minutes)} phút</dd></div>
        <div><dt>Thời gian đệm</dt><dd>{fmt(e.buffer_minutes)} phút</dd></div>
        <div><dt>Tổng thời gian quy đổi</dt><dd>{fmt(e.duration_minutes)} + {fmt(e.travel_minutes)} + {fmt(e.buffer_minutes)} = {fmt(e.time_cost_minutes)} phút</dd></div>
        <div><dt>Chi phí thời gian</dt><dd>{fmt(e.lambda_time)} × {fmt(e.time_cost_minutes)} = {fmt(e.time_points)}</dd></div>
        <div><dt>Chi phí di chuyển</dt><dd>{fmt(e.lambda_distance)} × {fmt(e.travel_minutes)} = {fmt(e.distance_points)}</dd></div>
        <div><dt>Chi phí độ khó</dt><dd>{fmt(e.lambda_difficulty)} × {fmt(e.difficulty)} = {fmt(e.difficulty_points)}</dd></div>
      </dl>
      <div className="route-cost-footnote">Chi phí là điểm đánh đổi trong mô hình, không phải tiền và không bị trừ vào điểm ĐRL chính thức. Thời gian quy đổi đã gồm di chuyển; trọng số khoảng cách là mức phạt di chuyển bổ sung. Độ khó và thời gian di chuyển là ước lượng của hệ thống, cần đối chiếu giờ bắt đầu/kết thúc với bài gốc. Có thể điều chỉnh trọng số rồi chạy tối ưu lại.</div>
    </div>
  </details>;
}
