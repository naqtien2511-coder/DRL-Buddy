# Kho hoạt động dạng bản tin · ảnh nguồn · Thư viện HCMUS

## Giao diện

- Kho dùng bố cục editorial: bài đầu trong kết quả lọc là bài nổi bật (desktop rộng), các bài tiếp theo hai cột; điện thoại một cột. Không tạo bài giả hoặc nhân đôi bài nổi bật.
- Ảnh thật từ nguồn, tiêu đề, đoạn dẫn, nguồn và ngày đăng tách với ngày diễn ra hoạt động. Poster dọc được giữ đầy đủ bằng `object-fit:contain`, không cắt mất thông tin. Ảnh chi tiết có chú thích nguồn và liên kết bài gốc.
- Không có ảnh/ảnh lỗi: dùng nền hình học và biểu tượng chủ đề, không giả làm ảnh bài báo. Ảnh tải lazy, decode async; `no-referrer` tránh gửi URL ứng dụng cho máy chủ ảnh. Không dùng HTML từ bài viết để render giao diện, không chèn ảnh AI thay ảnh nguồn.
- Giữ tìm kiếm, nhãn, phần quy chế, lọc đã tham gia, phân trang, lưu tham gia, trạng thái chờ lưu, reverse morph và xác nhận bỏ thay đổi. Điểm/quy chế chỉ có điều kiện; kiểu thẻ tin không làm thay đổi điều kiện cộng điểm.

## Luồng ảnh

Lỗi cũ: `CrawledPost` có `image_url` ở vài adapter nhưng `to_record` và pipeline lưu không giữ trường này.

Luồng mới: adapter → `CrawledPost.image_url` → `to_record` → `SourcePosts.image_url` + `Activities.image_url` → API activities → cover/detail. API kèm `source_name`, `source_url`, `published_at`. URL ảnh không hợp lệ bị loại; ưu tiên ảnh activity, dự phòng ảnh post.

- SQLite tự migrate thêm cột ảnh vào hai bảng, không xóa bài/điểm/tài khoản, không thêm cột ảnh vào lịch học. Không tải lại mọi bài cũ khi mở kho.
- CTSV và lịch sự kiện: giữ ảnh cấu trúc sẵn có. WordPress yêu cầu featured-media embed, dự phòng ảnh nội dung. Toán/FIT: ảnh metadata/ảnh khối nội dung nếu đọc được. RSS: media thumbnail/content, image enclosure hoặc img trong nội dung. Không phát sinh request tải ảnh ở backend.
- Bài cũ vốn chưa lưu URL ảnh sẽ có thẻ thay thế. Quét đầy đủ có thể bổ sung ảnh còn thiếu cho bài RSS/Toán/Thư viện gặp lại (không tạo trùng, không ghi đè ảnh/điểm hiện có); quick-scan vẫn bỏ URL đã biết. Không bảo đảm lấy lại toàn bộ lịch sử hoặc ảnh có cơ chế chống hotlink.
- Chỉ chấp nhận URL http/https công khai, không credentials, localhost/IP private/link-local, cổng khác80/443, data/javascript/file hoặc SVG. Không cung cấp endpoint proxy tải URL tùy ý. Ảnh vẫn tải từ máy chủ nguồn; có thể bị nguồn chặn hoặc mất khi offline. Không phải chức năng lưu trữ ảnh offline.

## Nguồn Thư viện

- Key `library_news_html`.
- https://glib.hcmus.edu.vn/vi/news
- Adapter `drl/library_crawler.py`; tổng catalog8nguồn.
- Đọc danh sách Drupal, tiêu đề và ảnh, trang node/news cùng host, phân trang có giới hạn; đọc nội dung `.field--name-body` của bài. Không ingest menu/footer khi thiếu khối bài.
- Ưu tiên ảnh metadata/ảnh bài, dự phòng thumbnail trong danh sách. Ngày đăng không bao giờ được gán thành ngày diễn ra. Nội dung còn qua bộ lọc hoạt động/ngày/đủ dữ kiện hiện có; không phải tất cả tin thư viện được đưa vào kho hay tự cộng ĐRL.
- `index.php/node` và `/node` chuẩn hóa cùng URL để tránh đọc/lưu trùng. Cần đăng nhập/chặn truy cập/thiếu cấu trúc trả lỗi, không sinh bài thay thế.
- Nguồn tự có trong Thu thập tự động, kiểm tra kết nối, quick-scan và bootstrap kho rỗng. Không thêm lịch nền mới.

### Kiểm tra nguồn thật và giới hạn

Công cụ đọc trang truy cập được danh sách và bài Scopus (`/index.php/node/783`), thấy ảnh Scopus/EDS và nội dung có thời gian/địa điểm/link đăng ký. Tuy nhiên request trực tiếp từ môi trường Python chạy thử trả **HTTP403** cả danh sách lẫn trang chi tiết. Không vượt chặn và **chưa xác nhận crawl end-to-end thành công trên nguồn thật trong môi trường này**. Ảnh poster Scopus công khai được dùng cho kiểm thử render qua phản hồi ảnh intercept; không đưa các fixture/bài minh họa vào database thật hay gói ZIP.

Nếu máy chạy thực tế cũng bị403, giao diện báo lỗi nguồn; không hứa chắc ảnh/bài Thư viện sẽ được tải. Có thể mở trang nguồn trong trình duyệt để đối chiếu. Không coi ảnh hay câu “xem xét ghi nhận tham gia” là bằng chứng đã phê duyệt điểm.

## Kiểm chứng

-245PASS Python focused CI; thêm20ca library/media/migration/dedup/security/source adapters. Full Python401PASS/7FAIL cũ (crawler/tách ngày và hai fixture lộ trình ngày cố định).
-63PASS Node; production frontend buildPASS (cảnh báo kích thước chunk hiện hữu).
-PlaywrightPASS: `warehouse_editorial`, `career_tournament_scoring`, `reading_plan_refresh`, `warehouse_filter_transparency`, `activity_morph`, `activity_blank_exit`, `profile_score_animation`, `warehouse_pdf_scoring`, `route_cost_refresh`.
-Kiểm tra320/390/768/1024/1440, sáng/tối, cover không co thành icon, ảnh hỏng/thiếu, URL nguy hiểm, referrer, poster dọc, chú thích, lọc/phân trang/đánh dấu tham gia, detail/back, focus/scroll/keyboard và reduced-motion. Browser API và ảnh được intercept, Python evaluator/serializer có test thật với DB tạm.
-Hai test morph/blank-exit cập nhật giả định hình học và thao tác mở disclosure hiện tại, không thay hành vi sản phẩm. Profile animation có một lần assertion timing tức thời không đạt, chạy lại không đổi code đạt; không sửa luồng profile trong đợt này.
