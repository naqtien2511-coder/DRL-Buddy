# Kho / Chi tiết / Quy chế — ưu tiên điểm, đọc rõ và thao tác liền mạch

## Thay đổi theo góp ý

1. **Tiêu đề thiếu B:** nguồn Thư viện tự ghi “ÁO CÁO CHUYÊN ĐỀ…”. `backend/activity_display.py` sửa đúng mẫu này thành “BÁO…” khi trả danh sách/lộ trình, kèm `source_title` và ghi chú chuẩn hóa. Không sửa title/raw_text trong SQLite và không đổi điểm. Không tự sửa mọi từ “Áo”. Trang chi tiết ghi rõ điều chỉnh, vẫn mở được nội dung/bài gốc. Đoạn dẫn lặp y nguyên tiêu đề không còn được dùng làm mô tả giả.
2. **Điểm ở thẻ:** +5đ/+5–10đ lớn29–32px, xanh cyan ở dark và xanh đậm đủ tương phản ở light, trong vùng điểm tách nhẹ. Điều kiện/mục quy chế vẫn ở cạnh điểm. “Chưa đủ căn cứ” dùng chữ vừa và màu trung tính, không biến thành điểm hứa hẹn.
3. **Tích nhanh:** mọi thẻ, kể cả bài nổi bật và thẻ lưới, có cùng một nút check ở góc trên phải. Nút nằm ngoài button mở chi tiết, có aria-label/pressed, khóa khi lưu, giữ xử lý lỗi và không tự mở trang chi tiết. Chỉ cập nhật participation theo phản hồi thành công, không chốt điểm chính thức. Không tạo hai nút trùng chức năng trên một thẻ.
4. **Bố cục ảnh:** khung lưới16:9, ảnh ngang cover/top; poster dọc contain/top để không cắt chữ. Đoạn dẫn15px/line-height1.8; viền rõ hơn, nền tối vẫn dịu. Giữ ảnh thật/no-referrer/lazy và fallback ảnh hỏng.
5. **Chi tiết:** dưới3thẻ thông tin và hàng căn cứ thu gọn là hai cột khoảng41:59. Trái là poster/chú thích/bài gốc; phải là02Nội dung & chuẩn bị rồi03Ghi nhận tham gia. Điểm lớn nằm ngay trong vùng checkbox, cạnh “Đã tham gia”; nút Lưu ngay dưới. Checkbox vẫn là draft đến khi Lưu, bị khóa trong lúc lưu. Không có ảnh hoặc tải ảnh lỗi: không để cột trống. Dưới768px xếp một cột, không tạo vùng cuộn lồng. Không ép mọi bài dài vào một màn hình bằng cách cắt nội dung.
6. **Hướng dẫn:** chuyển nút Hướng dẫn bắt đầu lên ngay dưới logo trong DOM và thứ tự bàn phím. Không thêm một launcher trùng. Tagline sidebar14px, màu phụ dark#cbd5e1/light#475569. Bộ đếm kết quả ở phần đầu kho được giữ.
7. **Quy chế:** mỗi mục có làn nội dung/điều kiện bên trái và điểm căn phải. Mức đơn28px; ghi chú và minh chứng15px, có đường phân cách. GPA1.2/1.4 thành các ô mức điểm (hai cột khi đủ chỗ); nhiều vai trò/cấp tổ chức thành bảng nhãn–điểm, giữ đơn vị áp dụng. Mobile giữ điểm đơn bên phải, bảng nhiều bậc xuống dưới để không ép chữ. Điểm trừ vẫn âm và có màu riêng.

## Ranh giới dữ liệu

- `regulationPoints.mjs` chỉ định dạng chuỗi đã có: giữ nguyên mốc<, dấu+/−, nhãn vai trò/cấp và đơn vị. Không cộng, làm tròn, suy trần hay tự gán mức thưởng. Nếu không phân tích chắc chắn hoặc các nhánh khác đơn vị, hiển thị nguyên văn.
- Không sửa `drl/regulation.py`, scorer, chi phí tối ưu, quy tắc minh chứng, điểm nền đồng bộ hay luồng save→scroll→animate của hồ sơ.
- Không thay chính sách crawler/403 của nguồn Thư viện hoặc sinh bài mới để làm giao diện đẹp. Browser fixtures không được ghi vào DB thật/gói ZIP.

## Kiểm chứng

- Python focused CI247PASS; full403PASS/7FAIL cũ (crawler/tách ngày và hai fixture lộ trình dùng ngày cố định).2test mới kiểm tra sửa tiêu đề có giới hạn và không ghi đè DB.
- Node70PASS;7test mới về điểm/khoảng/unknown, đoạn dẫn trùng, GPA/đơn vị/dấu âm và fallback.
- Production build/compilePASS; cảnh báo bundle-size hiện hữu.
- Playwright `activity_regulation_reading_test.cjs`PASS:320/390/768/1024/1440, light/dark, chữ/điểm đủ cỡ, geometry hai cột, ảnh lỗi không cột trống, draft checkbox, check nhanh ở thẻ thứ hai, lưu lỗi không ghi nhận, tìm kiếm/phân trang, nguồn ảnh/referrer, help gần logo, điểm/GPA/điều kiện/quy chế4.7/6.4. Toàn bộ API browser và ảnh được intercept; quy chế/evaluator Python thật. Poster Scopus có sẵn dùng làm ảnh test render, không giả là bài EDS thật.
- Hồi quy browserPASS: `warehouse_editorial`, `warehouse_pdf_scoring`, `reading_plan_refresh`, `activity_morph`, `activity_blank_exit`, `official_regulation`, `profile_score_animation`.
- `official_regulation_test.cjs` cập nhật các assertion copy/định dạng điểm cũ và chờ HTTP save thay vì tên CSS toast đã cũ; vẫn kiểm tra điểm nền không đổi và không cộng lại khoản included.
- Ảnh chụp desktop detail, kho và quy chế đã được xem lại; không xác minh native Windows/Safari.
