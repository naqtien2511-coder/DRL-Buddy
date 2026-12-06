# Lưu/khôi phục dữ liệu HCMUS theo tài khoản

## Hành vi dành cho người dùng

- Đăng nhập bằng phương thức có sẵn (tài khoản ĐRL Buddy hoặc Google được cấu hình), mở **Tài khoản**, nhập JSON.
- Hồ sơ, điểm/tiến độ tiêu chí, mục tiêu, thời khóa biểu, đánh dấu tham gia và lịch sử đồng bộ được lưu riêng theo tài khoản. Tải lại trang hoặc đăng nhập lại cùng tài khoản sẽ khôi phục dữ liệu từ SQLite. Hai tài khoản dùng cùng MSSV vẫn độc lập.
- Không lưu nguyên văn file/ô dán JSON làm bản nháp. JSON được phân tích thành bản ghi nghiệp vụ; ô dán trống sau đồng bộ không có nghĩa dữ liệu đã mất. Giữ file gốc nếu cần bản sao.
- Dữ liệu từng đồng bộ trước phiên bản này chưa có chủ sở hữu: **giữ nguyên trong database**, không đoán theo MSSV, Google/email hoặc tài khoản đăng nhập đầu tiên. Đăng nhập đúng tài khoản và nhập lại file JSON **một lần**. Những lần đăng nhập sau không phải nhập lại trừ khi cập nhật dữ liệu.
- Chế độ khách gắn với cookie ngẫu nhiên riêng của trình duyệt, không phải dữ liệu dùng chung toàn máy chủ. Cookie HttpOnly, SameSite=Lax, 30 ngày; mất/xóa cookie hoặc đổi trình duyệt không khôi phục được phiên khách. Dữ liệu khách không tự chuyển vào tài khoản khi đăng nhập.
- Hai card Hồ sơ/Đồng bộ JSON kéo dài bằng nhau khi ở cùng hàng (từ 1100px). Dưới ngưỡng đó xếp dọc với chiều cao tự nhiên. Mở hướng dẫn/video vẫn giữ chiều cao hai khung bằng nhau.

## Lưu trữ và phạm vi

Vẫn dùng **một file SQLite**, cùng đường dẫn `SMART_DRL_DB`. Không đổi sang nhiều file hoặc thêm dịch vụ lưu trữ.

Các bảng cá nhân `StudentProfile`, `StudentCriterionProgress`, `StudentSchedule`, `StudentActivityDone`, `AuditLogs` có `owner_key`:

- `user:<id>`: xác định từ session hợp lệ do server cấp, hỗ trợ cùng cách cho local/Google.
- `guest:<token>`: token trình duyệt 256-bit, không lấy từ MSSV.
- Chuỗi rỗng: dữ liệu legacy/offline, không được web tự nhận.

`ContextVar` truyền phạm vi từ middleware qua threadpool FastAPI. Mỗi kết nối SQLite chụp phạm vi tại lúc mở thông qua hàm `current_owner()`. SQL cá nhân lọc cả owner và khóa nghiệp vụ. API không cho chọn owner qua body/query và không xuất `owner_key`. Sửa/xóa lịch bằng ID ngoài phạm vi trả 404. Xóa tài khoản cũng xóa các bản ghi cá nhân của đúng owner trong cùng transaction.

Migration thực hiện trong transaction, giữ bản ghi/ID và cột hiện có; UNIQUE của tiến độ và tham gia bao gồm owner để không xung đột khi hai tài khoản trùng MSSV. Khởi tạo lặp lại không nhận lại hoặc xóa dữ liệu cá nhân. Các hàm dọn hồ sơ demo cũng chỉ tác động phạm vi đang chạy, không xóa bản ghi tài khoản khác cùng MSSV. Dùng `python -m backend.start` hoặc `bash run.sh` để chạy migration trước khi phục vụ; không chạy trực tiếp uvicorn trên database chưa migrate.

Danh mục hoạt động/bài đăng/tiêu chí chính thức vẫn dùng chung. Không xuất tên/điểm tối đa tiêu chí từ JSON cá nhân vào danh mục chung. Điểm và giới hạn từ JSON vẫn nằm trong tiến độ riêng; tiêu chí chưa có tên danh mục hiển thị mã tiêu chí.

## Extension và cookie

Extension cũ gửi `/api/v1/extension/sync` bằng `credentials: omit`, nên không thể xác định tài khoản đang đăng nhập trên Web. Không khắc phục bằng việc nhận theo MSSV hoặc mở CORS có cookie cho mọi origin.

Nút **Xuất JSON & mở Web** bây giờ xuất file và mở Web: người dùng đăng nhập rồi nhập file trong Tài khoản. Không báo đã lưu vào tài khoản khi request không mang session. Endpoint sync cũ giữ khả năng tương thích cho client cùng phiên; request không có cookie chỉ tạo phạm vi khách tách biệt. Thu thập Facebook/bài đăng công khai không thay đổi.

## Triển khai và an toàn

1. Sao lưu nhất quán database bằng `scripts/manage_database.py backup` trước khi nâng cấp; không copy riêng file đang chạy bỏ sót WAL. Backup chứa toàn bộ dữ liệu riêng và session, không công khai.
2. Dừng instance cũ, triển khai code mới, khởi động bằng `python -m backend.start` với **cùng `SMART_DRL_DB`**. Chỉ chạy một instance với thiết kế SQLite hiện tại.
3. Kiểm tra hai tài khoản độc lập bằng dữ liệu giả. Thông báo cho người dùng legacy đăng nhập và nhập lại JSON một lần.
4. **Render free/filesystem tạm vẫn có thể mất toàn bộ database khi restart/redeploy.** Lưu theo tài khoản không sửa được giới hạn hosting. Cần persistent disk/volume và backup để giữ qua redeploy. Repo không tự tạo disk hay nâng gói trả phí. Xem [DEPLOY.md](DEPLOY.md) và [SQLITE_STORAGE.md](SQLITE_STORAGE.md).
5. Đây chưa phải kiểm toán bảo mật toàn hệ thống: API quản trị danh mục/cấu hình chung vẫn cần xác thực/phân quyền, HTTPS, rate limit và bảo vệ bằng reverse proxy trước khi dùng dữ liệu thật. Streamlit/offline mặc định chỉ dùng phạm vi legacy; demo seed có force là công cụ phá hủy dành cho test, không dùng trên DB vận hành.

## Kiểm thử

- `python -m pytest -q tests/test_account_academic_scope.py`: 9 test, SQLite tạm và API thật: cùng MSSV, login/logout, tiến trình mới, IDOR lịch, mục tiêu, tham gia, đồng bộ lại điểm 0, guest không nhận ngầm, request song song, owner injection, xóa tài khoản, migration và dọn demo, tên tiêu chí không rò sang danh mục.
- `ALLOW_SYNTHETIC_ACCOUNT_WRITES=1 BASE_URL=http://127.0.0.1:20243 PLAYWRIGHT_MODULE=/path/to/playwright node devtests/account_owned_sync_test.cjs`: chỉ chấp nhận server test riêng cổng 20243 với DB giả; không chạy với DB vận hành. Đăng ký hai tài khoản, nhập file JSON qua UI, reload/login trình duyệt mới, điểm/lịch riêng; đo hai khung 1100–1568px, xếp dọc 320–1099px, cả hai theme, hướng dẫn/video mở.
- Hồi quy Account character/skeleton, tutorial điều hướng và native video PASS. Sửa đo vị trí tutorial khi responsive reflow khiến mục tiêu rơi vào khoảng không đủ chỗ giữa spotlight và caption.
- Build frontend PASS. Full pytest: 251 PASS, 7 FAIL trong core parsing/pathway; chạy bản database/auth/main trước sửa ở thư mục baseline độc lập cũng ra đúng 7 lỗi đó (không phát sinh từ thay đổi này). Node toàn bộ: 48/49 PASS; một lỗi `crawler_feedback` cũng xuất hiện trên public HEAD trước thay đổi. Không báo toàn bộ suite xanh.

### Thu gọn khung đồng bộ

Hướng dẫn lấy JSON mặc định **đóng cho mọi tài khoản**, cả khi chưa từng đồng bộ hoặc chưa nhận trạng thái; chỉ mở khi bấm “Cách lấy file?”/hàng hướng dẫn. Không tự mở lại khi tải trạng thái. Rút gọn ghi chú lưu trữ và riêng tư, không thu nhỏ cỡ chữ. Giữ hướng dẫn, video native và tải video khi cần. Hai card vẫn bằng chiều cao ở desktop. Kiểm thử `devtests/account_compact_sync_test.cjs`: 793.64px khi đóng so với 1231.61px khi mở tại viewport 1440px (giảm khoảng 36%); kiểm tra hai theme 320–1440px và đóng lại trở về chiều cao gọn. API được mock, không ghi dữ liệu người dùng.
