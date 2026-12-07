# Giải thích chi phí dễ đọc · DXC · Giải cờ

## Thay đổi

- “Vì sao gợi ý hoạt động này?”: kết luận theo lựa chọn NET, lý do bằng ngôn ngữ thường, thời gian theo giờ/phút, ba vế điểm dự kiến − chi phí = giá trị còn lại. Công thức đầy đủ nằm trong disclosure riêng, mở được bằng bàn phím và không đóng disclosure cha.
- Thời lượng từ 24 giờ: cảnh báo kiểm tra lại dữ liệu; API trả `duration_basis` và `duration_needs_review`. Giữ nguyên chi phí thuật toán, không rút ngắn lịch nhiều ngày hoặc giả định số buổi. Ví dụ 5760 phút =96 giờ; 5−58.35=−53.35. Đây là đánh đổi trong mô hình, không trừ điểm ĐRL.
- DXC: nội dung tham quan văn phòng có ServiceNow Career/phát triển sự nghiệp → **đề xuất mục1.9, Phần1/Tiêu chí3, +5 có điều kiện**. Cần Khoa xác nhận cách quy đổi, có tên trong danh sách chính thức và tham gia đúng yêu cầu; chỉ đăng ký chưa đủ. Không cộng thêm3.8 cho cùng hoạt động. Company visit chỉ có tên công ty, không có căn cứ hướng nghiệp: vẫn chưa đủ căn cứ.
- Mục3.8 chỉ áp theo nội dung tư vấn tuyển sinh/Ngày hội việc làm, không vì tên công ty hay chữ Career đơn lẻ.
- Teacher Appreciation Tournament2026: nhận diện Tournament và bằng chứng cờ/thể thao trong nội dung, kể cả tiêu đề Unicode cách điệu → **mục3.1, +5 cấp Khoa/+10 cấp Trường trở lên**, phải hoàn tất vòng đầu. Không rõ cấp: `level_pending=true`, khoảng5–10 có điều kiện, hai lựa chọn điểm hiển thị ở phần căn cứ. Không suy cấp Trường từ tên CLB thuộc Trường. Ghi rõ cấp CLB/lớp chưa đủ để tự áp5–10.
- Những điểm trên là gợi ý đối chiếu, **không phải điểm đã được trường phê duyệt**. Tiến độ có điều kiện vẫn đóng góp0–mức tối đa, không bảo đảm mức tối thiểu5.
- Nội dung chưa đối chiếu được không còn tái sử dụng Phần4/nhóm AI cũ. Vẫn tính số hoạt động tham gia, ở nhóm chưa rõ. Giữ nguyên phân loại/điểm ADMIN_SET tường minh và không âm thầm ghi đè database.

## Nguồn

Quy chế PDF hợp nhất: https://hcmus.edu.vn/wp-content/uploads/2026/06/QD-1028-2739-QC-DRL-2020_2023.pdf — mục1.9,3.1 và sửa đổi3.8 năm2023. Nội dung DXC trong dữ liệu thực được kiểm tra chỉ đọc; giải cờ đối chiếu nội dung ảnh người dùng. Không tự tải hay suy nội dung điều lệ từ URL rút gọn.

**Giới hạn:** ngày giờ DXC đang lưu khác giờ ghi trong nguồn (nguồn13:30–15:30, dữ liệu00:00–13:30); đợt này không ghi lại database hay sửa toàn bộ bộ tách ngày. Cảnh báo thời lượng không thay thế việc xác nhận giờ từng buổi. Bộ đối chiếu điểm là heuristic, không quyết định thay Khoa/Trường.

## Kiểm chứng

- Python focused CI:212PASS (gồm13ca mới career/tournament/long duration và1ca phân bổ tham gia chưa rõ).
- Python đầy đủ:381PASS/7FAIL đã có từ trước, liên quan crawler/tách ngày và fixture lộ trình dùng ngày cố định; không tuyên bố toàn bộ dự án xanh.
- Node:60PASS, gồm3ca mới cho định dạng giờ/phút, kết luận theo lựa chọn thật và cảnh báo không đổi phép tính.
- Frontend production buildPASS (cảnh báo kích thước chunk hiện hữu).
- Playwright `route_cost_refresh_test.cjs`, `career_tournament_scoring_test.cjs`, `warehouse_pdf_scoring_test.cjs`, `profile_score_animation_test.cjs`:PASS. Kiểm tra320/390/768/1024/1440, sáng/tối, disclosure lồng, bàn phím, reduced-motion, không tràn ngang; API browser được mock, scoring và serializer Python thật. Ảnh giao diện chi phí được xem lại.
- Không sửa điểm đồng bộ, luồng save→scroll→animate, điều kiện minh chứng, trần điểm hoặc trọng số chi phí.
