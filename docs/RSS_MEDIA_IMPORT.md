# RSS: giữ ảnh gốc, đối chiếu poster theo tiêu đề và nhập thủ công

## Lỗi ảnh đã tìm được

Cả hai feed được người dùng nêu đều có `<media:content medium="image" url="…">` và ảnh trong HTML description. Adapter tự quét cũ có đọc ảnh, nhưng **luồng nhập RSS trực tiếp `/api/v1/extension/feed` bỏ metadata ảnh**, chỉ lưu chữ. Vì vậy ảnh chờ trong Kho không chứng minh feed không có ảnh.

Luồng nhập mới giữ media:content/thumbnail, image enclosure RSS/Atom, rồi ảnh inline; chặn URL nguy hiểm và bỏ video/audio. Đồng thời giữ tiêu đề RSS, đơn vị tạo bài, tên feed và ngày xuất bản riêng với ngày sự kiện. Query theo dõi như `fbclid` của RSS.app không tạo thêm một nguồn mới; query chữ ký của URL ảnh được giữ nguyên.

## Hành vi mới

1. Ảnh có sẵn trong RSS được lưu cùng bài, không tìm ảnh khác khi đã có ảnh nguồn.
2. Khi feed thiếu ảnh, thử đối chiếu tiêu đề gốc với bài chính thức: tối đa 2 bài thiếu ảnh mỗi lần nhập, ngân sách 4 giây/bài. Hiện tra cứu danh sách Khoa Toán – Tin học và bài gốc thuộc `*.hcmus.edu.vn`; **không phải bộ máy tìm kiếm toàn Internet**. Tiêu đề cần có ít nhất 4 từ phân biệt khớp với tỷ lệ cao. Không lấy ảnh stock, biểu đồ bài báo khoa học khác, logo, avatar hoặc ảnh từ bài tiêu đề không khớp.
3. Nhập lại feed chỉ bổ sung ảnh thiếu, làm mới URL ký số cho cùng asset Facebook và báo số bài được bổ sung. Không nhân đôi bài/hoạt động, không sửa nội dung, điểm, xác minh hoặc đánh dấu tham gia.
4. Chi tiết hoạt động có nút **Tìm ảnh theo tiêu đề gốc** / **Cập nhật ảnh từ nguồn**. Nút kiểm tra lại feed, sau đó đối chiếu bài chính thức. Hữu ích cho bài cũ đã trôi khỏi feed và ảnh CDN hết hạn. Thao tác cập nhật ảnh chủ động có thể thay ảnh cũ bằng ảnh từ nguồn đã đối chiếu; lần nhập lại tự động không ghi đè ảnh khác đã có.
5. Ảnh đối chiếu có nhãn và link **Xem nguồn ảnh**; không giả làm ảnh lấy trực tiếp từ RSS. Chưa khớp thì báo chưa tìm được, không gắn ảnh ngẫu nhiên. HTTP đọc Kho không tìm ảnh/tải trang từ xa; lỗi tra ảnh không làm mất hoạt động hoặc lỗi toàn Kho.
6. Feed `T7gM0hv4pxdmRErl.xml` vẫn **không nằm trong 7 nguồn tự quét**, nhưng được nhập thủ công bình thường. Đã bỏ chặn HTTP 410 của bản trước vì cách chặn đó không giải quyết yêu cầu nhập feed. Chỉ khi người dùng nhập lại thủ công thì nguồn đã gỡ mới chuyển thành `rss-extension` / `MANUAL_ONLY`; hàng đợi của adapter tự quét cũ vẫn bị bỏ qua.

## Poster thật của ví dụ người dùng

Đã tìm trên website Khoa và kiểm tra cả bằng trang công khai lẫn bộ tra cứu mới:

- Bài: https://www.math.hcmus.edu.vn/tin-tuc/tin-nghien-cuu/1456-seminar_thong_ke-09-12-26
- Poster: https://www.math.hcmus.edu.vn/images/2026/Pictures/Seminar_Thong_ke_09-12_2026.png

Đây là poster đúng chủ đề **Logistic Regression Model For Differentially-Private Matrix Masking Data**, không phải ảnh minh họa tạo mới. Chỉ bổ sung ảnh, không tự đổi ngày/điểm của dữ liệu đã lưu theo thông tin trong poster.

## Kiểm chứng thực tế

Đã gọi **đúng endpoint nhập RSS**, tải feed thật qua DNS-pinned HTTP và lưu vào SQLite thử nghiệm tách biệt:

| Feed | HTTP | Bài mới | Có ảnh |
| --- | --- | --- | --- |
| `KAZ5WoPEDjOYJCFw.xml` | 200 | 5 | 5/5 |
| `T7gM0hv4pxdmRErl.xml` | 200 | 16 | 16/16 |

Thử xóa riêng URL ảnh trong DB thử nghiệm rồi nhập lại T7g: **0 bài mới, 16 bài trùng, bổ sung ảnh cho 1 bài**; vẫn 21 hoạt động, đánh dấu tham gia giữ nguyên. Health, Dashboard, Kho hoạt động và danh sách nguồn đều HTTP 200. Không nhập dữ liệu thử vào DB người dùng.

**Chưa có log triển khai của lỗi 500 ban đầu**, vì vậy không kết luận rằng chặn 410 hay thiếu ảnh là nguyên nhân của lỗi 500 đó. Luồng mới đã được nhập thật thành công trong môi trường kiểm chứng; nếu máy chủ triển khai vẫn lỗi cần endpoint/thời điểm/traceback backend, không gửi cookie/token hoặc database cá nhân.

## An toàn và giới hạn

- HTTP giới hạn thời gian, dung lượng, số redirect; DNS-pinned IP, từ chối IP nội bộ; URL mỗi redirect được kiểm tra lại. Tra ảnh chính thức còn giới hạn hostname HCMUS ở mọi redirect.
- Không tải file ảnh qua server/proxy, chỉ lưu URL nguồn. Trình duyệt tải lazy/no-referrer và có fallback ảnh hỏng. URL CDN Facebook có thể hết hạn; dùng cập nhật ảnh/nhập lại khi cần.
- Trang gốc có thể đổi, chặn bot hoặc chưa có poster; tra cứu chỉ duyệt hữu hạn danh sách hiện tại, không hứa tìm được mọi bài lịch sử. Không tự tạo ảnh thay thế để giả làm ảnh sự kiện.
- Migration chỉ thêm `image_page_url` và `image_method` vào SourcePosts; giữ dữ liệu còn lại.

## Test

```bash
python -m pytest -q tests/test_rss_images.py tests/test_rss_recovery.py tests/test_extension.py
node --test tests/*.test.mjs
npm run build --prefix frontend
PLAYWRIGHT_MODULE=/path/to/playwright RSS_POSTER=/path/to/downloaded-poster.png node devtests/rss_images_test.cjs
```

Test tự động dùng XML/HTTP fixture và SQLite tạm, không cần mạng thật; kiểm chứng mạng thật ở trên là một lượt riêng. Browser dùng POST fixture, kiểm tra nhập feed, lỗi nguồn cô lập, ảnh poster thật, attribution, không đổi tham gia và không tràn ngang sáng/tối từ 320 đến 1440px.

### Kết quả kiểm thử của bản cập nhật

- 17 test ảnh RSS mới: đạt; nhóm CI sau cập nhật: **281 đạt**.
- Node **70 đạt**; build Vite và compile Python: đạt.
- Browser `rss_images`, `rss_recovery`, `activity_regulation_reading`: đạt.
- Full Python: **437 đạt, 7 lỗi cũ ở test_core còn tồn tại** (tách ngày/deadline, duration/time range, nội dung/diễn giả, hai fixture lộ trình ngày cũ), không phát sinh lỗi mới trong lần chạy này. Không tuyên bố full suite xanh.
- Không xác nhận Windows/Safari hay kết quả rollout trên máy chủ public; đã kiểm tra môi trường workspace và gói local.
