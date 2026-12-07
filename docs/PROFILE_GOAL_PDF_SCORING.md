# Thanh mục tiêu hồ sơ và điểm Kho theo PDF

## Hai nguồn dự kiến, không trộn thành một tổng

1. **Phân bổ hoạt động trên Tổng quan**: từ các hoạt động đánh dấu đã tham gia, cộng khoản cán bộ/trừ vi phạm đã xác nhận chưa tính; cắt trần nhóm, trừ vi phạm, chặn tổng trên100. Không lấy tổng đồng bộ làm nền.
2. **Thanh mục tiêu trong Hồ sơ**: kịch bản `min(100, điểm nền + cán bộ đủ điều kiện chưa tính − khoản trừ chưa tính)`. Không cộng thêm dự kiến từ Kho, không ghi ngược kết quả vào `current_total_score`. Nếu điểm nền đã bị trường chặn100 thì không thể khôi phục tổng trước chặn; đây chỉ là kịch bản từ điểm nền đang có, không phải phép tái tính bảng điểm chính thức.

Khoản đã tính/chưa rõ: không áp dụng lại. Vai trò cán sự đơn thuần không đủ: mục4.7 cần Ban cán sự lớp và đánh giá hoàn thành tốt trở lên ở kỳ đánh giá. Khi có TC_4 chi tiết đúng tài khoản/MSSV/học kỳ, khoản cộng bị giới hạn bởi dư địa25 điểm. Nếu chưa có chi tiết, hiện lưu ý còn phụ thuộc trần nhóm4. Không có điểm nền thì hiện dấu gạch và lời nhắc, không tự coi là0. Điểm trừ không có sàn0 trong phép tính; thanh hiển thị giới hạn0–100%, vẫn hiện số âm rõ ràng. Không suy xếp loại chỉ từ số điểm.

### Lưu, cuộn đến thanh điểm rồi chạy chuyển động

- Theo yêu cầu mới: bản nháp không thay thanh điểm. Lưu thành công → cuộn đến thanh và đợi cuộn ổn định → cập nhật số/thanh. Lưu lỗi không cuộn, không replay. Dữ liệu background được tải lại nhưng không unmount thanh đang chạy.
- Hiệu ứng giảm900ms/gain650ms: nội suy số và thanh cùng nhịp, badge chênh lệch và vệt phần bị mất mờ dần. Bấm nhanh hủy khung cũ, tiếp tục từ vị trí đang hiển thị, không cộng dồn timer.
- Mục tiêu cũng chỉ cập nhật sau khi lưu; thay tỷ lệ không sinh badge giảm điểm.
- Tôn trọng `prefers-reduced-motion` và cấu hình tắt animation, kể cả chuyển cấu hình khi đang chạy. Progressbar có nhãn, phần trăm và mô tả điểm thực tế cho công cụ hỗ trợ; decoration không đọc lại mỗi frame.
- Đã xác nhận **chưa tính**: sửa số lần/trường hợp/chọn bỏ mục giữ xác nhận; dự kiến được áp dụng sau khi lưu. Nếu trước đó **đã tính**, sửa khai báo đưa về **chưa rõ**, cần xác nhận lại. Đổi điểm nền reset xác nhận; đổi MSSV/học kỳ xóa lựa chọn của bản nháp mới. Không xóa hồ sơ cũ.

## Kho hoạt động: có điều kiện, không phê duyệt bằng từ khóa

Nguồn: [QĐ1028/2020 + sửa đổi2739/2023](https://hcmus.edu.vn/wp-content/uploads/2026/06/QD-1028-2739-QC-DRL-2020_2023.pdf). Máy đối chiếu bảo thủ ở `drl/activity_scoring.py`, dữ liệu quy chế ở `drl/regulation.py`.

Các mục đã hỗ trợ bước đầu:1.6,1.9,2.2,2.3,3.1,3.8,3.9,3.10,3.13,4.2,4.3,4.5,4.6. Chưa bao phủ mọi mục PDF hay mọi cách diễn đạt. Mục chưa nhận diện đủ dữ kiện hiển thị **Chưa đủ căn cứ**; không mặc định3–5, không dùng dự đoán tuyến tính làm phương án dự phòng. Hoạt động vẫn ở Kho nhưng không được gán điểm để tối ưu lộ trình.

- Hiến máu: mức10 ở4.2, cần giấy chứng nhận, không áp cho chỉ đăng ký/hỗ trợ.
- Hội thảo học thuật/kỹ năng phù hợp:5 ở1.9.
- Khảo sát môn học:5 ở2.2 khi đủ điều kiện trên50% môn/năm cuối đánh giá khóa học; không cộng5 mỗi môn. Tổng dự kiến/lộ trình gộp một lần trong học kỳ.
- Tình nguyện4.3: chỉ suy mức khi bài ghi rõ thời gian thực tế phục vụ. Không dùng khoảng ngày diễn ra hoặc `duration_minutes` lịch sự kiện thay cho thời gian phục vụ.
- Tuyển CTV/BTC không tự áp mức người tham gia. Nhãn có liên quan/đã xác minh không tự chứng minh mọi điều kiện đã đạt.
- Chi tiết hiển thị mục, điều kiện/minh chứng, đường dẫn PDF và cảnh báo chưa phải điểm được duyệt.
- Mức dự kiến có điều kiện đóng góp **0 đến mức quy chế**, không cam kết cận dưới được hưởng. Tổng vẫn áp trần nhóm.
- `ADMIN_SET` cũ được giữ và ghi rõ nhập tay/chưa đối chiếu PDF. Các số lịch sử `DEFAULT_RANGE`, `POST_MENTION`, `PREDICTED_MODEL` không được coi là căn cứ. Không rewrite hàng loạt dữ liệu DB khi đọc. Bộ tuyến tính cũ chỉ còn ở `legacy_predict_new_activity` để tái lập thử nghiệm lịch sử.

API Kho trả `scoring` (`known`, `conditional`, `min/max`, `rule_code`, `conditions`, `source_url`, `official:false`). Dashboard/profile trả `goal_forecast`; dashboard cung cấp `deduction_options` tính đơn giá phía server. Không phát sinh migration mới cho thay đổi này.

## Kiểm tra

- Build production: đạt; còn cảnh báo bundle lớn sẵn có.
- Nhóm Python dùng trong CI mở rộng: **177 đạt**; riêng kiểm thử mới quy đổi/goal/parity **33 đạt**, gồm108 kịch bản đồng nhất Python/JS.
- Toàn bộ Node: **54 đạt**. Đồng bộ một assertion câu chữ phản hồi dọn bài cũ, vẫn kiểm tra không bịa số lượng khi thiếu counter.
- Toàn bộ Python: **349 đạt,7 lỗi cũ**: ngày đăng ký/ngày diễn ra, thời lượng, crawler gate, khoảng ngày và hai test lộ trình dùng ngày cố định phụ thuộc thời điểm chạy. Không tuyên bố full suite xanh.
- Playwright mới: `profile_score_animation_test.cjs`, `warehouse_pdf_scoring_test.cjs` đạt; kiểm tra bấm nhanh, vệt mất điểm thật, trạng thái xác nhận, khoản cán bộ bị trần, nền không đổi, nền trống, số âm, settings/reduced-motion, sáng/tối320–1440px và căn cứ PDF/unknown. Các API trình duyệt dùng fixture tổng hợp, không sửa dữ liệu người dùng.
- Hồi quy `profile_adjustments_redesign_test.cjs`, `account_compact_sync_test.cjs`, `disclosure_sync_polish_test.cjs`: đạt. Chưa xác minh Safari, Windows native hoặc nền tảng triển khai bên ngoài.


## Bản đọc gọn và lộ trình nhất quán

Xem [bản sửa bốn giao diện và kiểm toán PDF](READING_PLAN_SAVE_REFRESH.md). Nhóm thử nghiệm phía trên mô tả mốc triển khai trước; kết quả kiểm tra mới nằm ở tài liệu bổ sung.
