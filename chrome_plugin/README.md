# Smart DRL Extension 1.1 (Manifest V3)

Một extension gồm bộ đọc Portal, Web ĐRL và module Facebook độc lập.

## Cài đặt
1. Tải `smart-drl-extension.zip` trên trang Thu thập OSA hoặc Thu thập tự động rồi giải nén.
2. Mở `chrome://extensions`, bật **Developer mode**.
3. Chọn **Load unpacked**, chọn thư mục có `manifest.json`. Ghim biểu tượng extension nếu cần.

Không chọn file ZIP trực tiếp. Sau khi cập nhật extension, tải lại tab nguồn.

## Web nhận dữ liệu
- Bản mã nguồn mặc định `http://localhost:3000`. FastAPI dự án thường chạy cổng 8000, hãy sửa URL tương ứng nếu chạy local.
- Gói ZIP tải từ Web có `install-config.json` điền sẵn URL Web hiện tại.
- URL đã lưu trong `chrome.storage.local` được ưu tiên. Nếu link tunnel thay đổi, cập nhật URL trong popup.
- Bấm **Lưu URL & cấp quyền kết nối** để cấp quyền tới đúng Web. Không tự cấp quyền truy cập toàn bộ website.
- Chỉ nhập địa chỉ gốc, không thêm `/api` hoặc đường dẫn trang. Chỉ dùng Web do bạn tin cậy/quản lý.

## Portal / Web ĐRL
Giữ bộ đọc bảng TKB và điểm/tiêu chí cũ, gói Schema 2, xuất JSON và copy JSON.
- Bộ đọc cũ: `portal.ctdb.hcmus.edu.vn` và `hcmus.drl.vn`.
- Thêm nhận diện `new-portal3.hcmus.edu.vn` và `ctsv.hcmus.edu.vn`, dùng cùng bộ đọc. DOM khác cấu trúc có thể cần cập nhật bộ đọc riêng.
- Tự đăng nhập, mở đúng trang TKB hoặc điểm/tiêu chí, bấm quét.
- Bổ sung **Gửi gói về Smart DRL**, đi qua cùng schema và hàm sync của Web. Nếu chỉ quét TKB, không gửi điểm 0 giả.
- Không có chức năng quét điểm học tập hoặc tin tức riêng trong bản extension gốc; bản này không giả lập các chức năng đó.

## Facebook
1. Mở Fanpage/Group bạn có quyền xem và tải vài bài; tự đăng nhập nếu cần.
2. Chọn 1–15 lần cuộn, mặc định 10.
3. Bấm **Quét bài đăng Facebook & Gửi về Smart DRL**. Extension chỉ mở rộng `Xem thêm`/`See more` trong bài, cuộn nhẹ và đọc DOM, tối đa 100 bài/lượt.

Không dùng cookie, token Facebook, API nội bộ, vượt CAPTCHA, tự tham gia nhóm hoặc truy cập nội dung bị hạn chế. Chỉ gửi nội dung bạn được phép thu thập và chia sẻ. Tôn trọng điều khoản nền tảng và quyền riêng tư của thành viên nhóm.

Bài thiếu permalink/nội dung sẽ bị bỏ qua. Facebook thay đổi DOM hoặc dạng bài có thể khiến không đọc được dữ liệu; kết quả không bảo đảm đầy đủ. Không tải ảnh/video hay OCR nội dung trong ảnh. `scraped_at` là thời điểm quét, không phải thời điểm đăng.

Service worker xử lý quét/gửi để không phụ thuộc popup còn mở. Mở popup lại để xem kết quả. Nếu gửi lỗi, dữ liệu bài được giữ cục bộ cho nút **Gửi lại bài đã quét**. Sau khi gửi thành công, nội dung tạm được xóa khỏi extension. Có nút xóa dữ liệu tạm thủ công. Không có tự động gửi lại khi chưa được yêu cầu.

Backend dùng pipeline NLP/địa điểm/thời gian/tiêu chí và chính sách điểm ước lượng hiện có. Bài nhập được lưu để kiểm tra, kể cả khi thiếu thông tin hoặc hoạt động đã qua. Không tự đánh dấu điểm là chính thức. Đối chiếu trong kho trước khi sử dụng.

## API
- `POST /api/v1/extension/facebook`: `{source_url, posts: [{post_url, content, scraped_at}]}`.
- `POST /api/v1/extension/sync`: `{payload: ...Schema2...}`.
- `POST /api/v1/extension/feed`: `{url: ...}` cho RSS/Atom công khai, không phải URL Facebook.
- `GET /api/extension/download` (alias `/api/v1/extension/download`).

Phản hồi Facebook/feed: `{ok, inserted, duplicates, activities, errors, message}`. Chống trùng URL/nội dung chỉ áp dụng luồng nhập mới, không đổi chính sách crawler cũ. Bài được lưu trước khi phân tích; nếu có lỗi phân tích, xem `errors` và kiểm tra bài trong kho.

Dự án này là React/Vite + FastAPI + SQLite, không phải Next.js/PostgreSQL. `saveFetchedPosts`/`extractInfo` TypeScript không tồn tại; adapter dùng pipeline Python hiện có, không tạo kho dữ liệu thứ hai.

## Giới hạn triển khai
Các endpoint extension dùng CORS `*`, không gửi cookie và không đổi CORS có credentials của các API khác. Bài đăng/hoạt động là danh mục chung. JSON học tập không gửi trực tiếp bằng request không có cookie: nút **Xuất JSON & mở Web** xuất file rồi mở Web để bạn đăng nhập và nhập file đúng tài khoản. Endpoint sync vẫn tồn tại cho client cùng phiên; request không cookie chỉ tạo dữ liệu khách tách biệt, không cập nhật tài khoản đang đăng nhập ở cửa sổ khác. Khi công khai dịch vụ nhiều người dùng cần bổ sung xác thực, phân quyền dữ liệu và rate limit ở máy chủ/reverse proxy. Chỉ cấu hình Web tin cậy.


Facebook reader v1.1.1: hover timestamp anchors before reading; accept top-level role=article, expand See more, and accumulate each scroll. Text must exceed 30 characters. Missing permalinks use a stable SHA-256 #post- identifier on the source page; this is not a direct link to a specific post. Photo/fbid links are preserved. Default 10 scrolls (up to 15) increases coverage but cannot guarantee 10–15 posts when Facebook loads fewer. Only user-accessible DOM is read; no login or CAPTCHA bypass.


### Facebook v1.1.2
Supports FeedUnit/story_message and message-only layouts without role=article, with scoped main-feed dir=auto fallback. Does not read sidebar/navigation/comments as posts. Failed scans include selector counts, not post bodies or cookies. After replacing the extension, reload both chrome://extensions and the Facebook tab. If still failing, share the diagnostic line (article/feedUnit/message/main/text/candidates) to identify the missing layout. Live Facebook verification is still required.

### v1.1.3
- Facebook scroll range 1–50 (default10), max100 posts per scan remains unchanged.
- Long scans remain busy up to5 minutes, including upload. A scan may finish earlier at100 posts.
- Preserve external hrefs, including Facebook link-shim targets, beside their visible labels in post content. No external links are fetched automatically.
- Warehouse opens extracted registration links directly. Unknown links, attendance and surveys are not automatically treated as registration.
