# Nguồn RSS trong Thu thập tự động

Nguồn được thêm:

- Tên: **Đoàn Khoa – Liên Chi Hội Toán - Tin học (RSS)**.
- Key: `math_youth_rss`.
- Feed: https://rss.app/feeds/T7gM0hv4pxdmRErl.xml
- Bộ đọc: `drl/rss_crawler.py`, đăng ký trong `drl/crawler.py`.

## Cách dùng

1. Deploy bản code mới hoặc khởi động lại backend local.
2. Mở **Thu thập tự động**. Nguồn hiển thị trong danh sách với nhãn **RSS / Tự động**; không cần thêm thủ công vào SQLite.
3. Bấm **Kiểm tra nguồn** để xem kết nối HTTP và việc đọc RSS có thành công hay không. HTTP 200 nhưng trả trang HTML báo lỗi/quota không được xem là RSS hợp lệ.
4. Bấm nút thu thập hiện có. Job quick-scan tự bao gồm nguồn này; bootstrap khi kho rỗng cũng dùng cùng catalog.
5. Bài được đưa qua bộ lọc hoạt động, ngày sự kiện và luồng phân tích/lưu hiện có. Xem bài đủ điều kiện tại **Kho hoạt động**. Số bài trong feed không đồng nghĩa số hoạt động sẽ xuất hiện trong kho.

## Hành vi

- Chỉ đọc feed phía backend; không đăng nhập Facebook và không tải lần lượt các URL bài, ảnh hoặc biểu mẫu.
- Đọc ảnh media/enclosure/nội dung khi có (URL được giữ riêng, không tải ảnh ở backend), tiêu đề, nội dung HTML chuyển thành văn bản, liên kết đăng ký, URL bài gốc, GUID và ngày xuất bản nếu hợp lệ. Ngày xuất bản không được gán thành ngày diễn ra sự kiện.
- Có giới hạn số bài mỗi lượt; quick-scan giữ giới hạn 10 bài mới của hệ thống, quét đầy đủ dùng giới hạn truyền vào (tối đa 100).
- Bỏ URL đã biết khi quét nhanh và kiểm tra URL/external ID trước khi lưu để tránh ghi trùng bài RSS trong các lượt tuần tự. Đây không phải ràng buộc UNIQUE toàn cục cho mọi nguồn hay bảo đảm chống race giữa nhiều tiến trình.
- Nguồn RSS được tạo theo URL một cách idempotent khi tải danh sách nguồn. Không thay đổi hồ sơ, tài khoản hay cấu trúc database cá nhân.
- XML không hợp lệ, DTD/entity, feed quá 4 MiB, HTTP lỗi, feed RSS.app hết hạn/hạn mức được báo là lỗi đọc, không tự bịa bài hoặc báo quét thành công.
- Số bài lấy được phụ thuộc cửa sổ lịch sử và hạn mức RSS.app. Không bảo đảm lấy toàn bộ lịch sử fanpage, không bảo đảm mọi bài có đủ dữ kiện ĐRL.
- Không chạy thêm lịch nền định kỳ mới. Tần suất lấy bài vẫn theo nút thu thập/bootstrap hiện có.

## Kiểm thử

- `tests/test_rss_crawler.py`: XML giả, HTML/đăng ký, ngày xuất bản, giới hạn, URL đã biết, feed lỗi/rỗng, sức khỏe RSS, lưu và chống trùng bằng DB tạm.
- Sau đợt thêm Thư viện HCMUS, catalog/health/job có8nguồn; xem `LIBRARY_EDITORIAL_WAREHOUSE.md`.
- `devtests/rss_source_test.cjs`: API giả, danh sách RSS, kết nối đọc được/không đọc được RSS, light/dark và 320–1440px.
