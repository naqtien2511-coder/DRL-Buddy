> **Lịch sử bản ab7738e.** Chính sách chặn nhập feed HTTP 410 dưới đây đã được bỏ theo yêu cầu tiếp theo: feed được gỡ khỏi tự quét nhưng vẫn nhập thủ công được. Xem [RSS và ảnh bài gốc](RSS_MEDIA_IMPORT.md) cho hành vi hiện tại.

# Gỡ nguồn RSS và gia cố API Kho hoạt động

## Thay đổi

- Đưa **Hướng dẫn bắt đầu** về cuối sidebar, sau menu như trước.
- Gỡ feed `https://rss.app/feeds/T7gM0hv4pxdmRErl.xml` khỏi catalog, lựa chọn quét và kiểm tra nguồn. Catalog còn **7 nguồn tự động**; nguồn thủ công đã lưu vẫn được hiển thị riêng.
- Nguồn đã lưu được đánh dấu `REMOVED_BY_USER` và không còn hiện trong danh sách thu thập. Không xóa bài gốc, hoạt động, điểm, tài khoản hoặc đánh dấu tham gia. Migration nhận diện cả nguồn `math_youth_rss` lẫn nguồn nhập tay cùng URL.
- Không tự tạo lại nguồn đã gỡ khi tải danh sách. Bản ghi còn trong hàng đợi bị bỏ qua trước khi ghi. Ô nhập RSS/Atom (`POST /api/v1/extension/feed`) từ chối riêng feed đã gỡ bằng HTTP 410, trước DNS/network; chuyển hướng vào URL đã gỡ cũng bị chặn.
- `_clean` chuyển NaN/Infinity, pandas NA/NaT thành JSON `null`, xử lý đệ quy DataFrame/Series/numpy và không lộ `owner_key`. Đây là một lỗi JSON có thể tái hiện độc lập, không phải kết luận về nguyên nhân ảnh lỗi người dùng.
- Chuẩn hóa hàng pandas trước tính điểm/ép cờ trong danh sách hoạt động. Yêu cầu `limit=1` của kiểm tra kho chỉ làm giàu một hàng thay vì toàn bộ kho; giới hạn HTTP từ 1 đến 400.
- Khởi chạy trực tiếp `uvicorn backend.main:app` cũng khởi tạo/migrate storage qua lifespan, thay vì phụ thuộc hoàn toàn vào launcher.

## Điều đã kiểm chứng / chưa kiểm chứng

Ảnh toast chỉ cho biết lỗi máy chủ chung, chưa cho biết endpoint, traceback hoặc thời điểm.
Đã tải feed người dùng nêu và tái nhập **16 bài** vào DB thử nghiệm tách biệt, theo cả adapter thu thập và đường nhập tay `/api/v1/extension/feed` (mô phỏng hành vi trước khi gỡ nguồn). Cả hai lưu được 16 hoạt động; đọc Kho hoạt động, Dashboard và danh sách nguồn đều HTTP 200. **Chưa tái hiện được lỗi 500 chính xác trong ảnh; chưa thể tuyên bố đã xác định và sửa tận gốc sự cố triển khai.** Không sửa/xóa DB đang dùng để làm mất dấu lỗi.

Có thể tái hiện lỗi JSON khi đưa NaN/Infinity vào phản hồi trước bản sửa, và lỗi ép `int(NaN)` với hàng DataFrame thiếu cờ. Schema hiện tại không cho NULL ở các cờ Activities; fixture thiếu cờ dùng để kiểm thử dữ liệu legacy/partial, không phải khẳng định DB hiện tại có NULL ở cột đó.

Nếu bản triển khai vẫn lỗi, cần lấy HTTP endpoint + thời gian lỗi + traceback backend (không gửi cookie, token, `.env`, dữ liệu hồ sơ hay DB cá nhân). Không có log triển khai hoặc truy cập máy chủ public trong lần kiểm chứng này.

## Kiểm thử

```bash
python -m pytest -q tests/test_rss_recovery.py tests/test_rss_crawler.py tests/test_crawler_source_catalog.py tests/test_crawler_health_feedback.py tests/test_crawl_jobs.py tests/test_sqlite_storage.py tests/test_extension.py
node --test tests/*.test.mjs
npm run build --prefix frontend
PLAYWRIGHT_MODULE=/path/to/playwright node devtests/rss_recovery_test.cjs
```

`test_rss_recovery.py` bao phủ migration lặp lại, nguồn cũ đổi type, giữ nguyên bài/điểm/tham gia, không hồi sinh từ hàng đợi, HTTP 410 trước network, JSON chuẩn với pandas/numpy, kho có hàng nullable, giới hạn đọc sớm, nhập feed hợp lệ/trùng/lỗi qua đúng endpoint và các API còn hoạt động. DB đều ở thư mục test. Kiểm thử browser dùng API fixture, không nhập feed thật/ghi dữ liệu thật; nguồn được kiểm tra qua GET. Kiểm tra vị trí nút trợ giúp, mở hướng dẫn, bỏ feed đã gỡ và không tràn ngang ở light/dark từ 320 đến 1440px.

RSS reader tổng quát và SSRF/XML/size protections vẫn được giữ. Test adapter dùng nguồn tổng hợp riêng, không bật lại feed đã gỡ.

### Kết quả lần kiểm tra này

- 17 test phục hồi RSS mới: đạt.
- Nhóm hồi quy CI: **264 đạt**; Node: **70 đạt**; build giao diện và compile Python: đạt.
- Browser `rss_recovery` và `activity_regulation_reading`: đạt (light/dark, 320–1440px).
- Full Python: **420 đạt, 7 lỗi cũ còn tồn tại** ở `tests/test_core.py`: tách deadline/ngày sự kiện, duration/time-range, cờ thiếu nội dung/diễn giả và hai fixture lộ trình ngày cũ. Không sửa các lỗi đó trong phạm vi này; không tuyên bố full suite xanh.
- Bốn endpoint health/kho/dashboard/nguồn trên preview đều trả 200 sau khởi động lại.
