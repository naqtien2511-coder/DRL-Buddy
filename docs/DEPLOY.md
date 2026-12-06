# Triển khai ĐRL Buddy

## Trạng thái

Cấu hình sẵn trong repo không có nghĩa dịch vụ hosting đã được tạo. Chủ repo phải kết nối tài khoản hosting và xác nhận các tài nguyên trước khi triển khai.

## GitHub và tự cập nhật

- Nhánh xuất bản: `main`.
- GitHub Actions chạy build frontend và nhóm test hồi quy khi có commit.
- Quyền SSH deploy key chỉ dành cho repo này. Private key không được đưa vào repo.
- Trong môi trường Arena hiện tại, mã làm việc ở `/home/user/smart_drl_assistant`; repo xuất bản sạch ở `/home/user/DRL-Buddy-publish`.
- Dùng `python scripts/export_public.py /home/user/DRL-Buddy-publish`, rà soát diff, chạy kiểm tra, sau đó commit/push bản thay đổi đã duyệt. Script không tự xóa file đã bị xóa ở nguồn; cần xử lý thủ công khi rà soát.
- Assistant chỉ cập nhật trong các lượt làm việc được yêu cầu. Không có tác vụ tự theo dõi khi phiên dừng. Private key có thể không tồn tại khi môi trường được tạo lại; khi đó tạo key mới và thu hồi key cũ.

## Public demo trên Render

1. Đăng nhập Render bằng tài khoản của bạn, cho phép truy cập repo `naqtien2511-coder/DRL-Buddy`.
2. Chọn New > Blueprint và chọn repo; kiểm tra tài nguyên trước khi xác nhận.
3. `render.yaml` cấu hình dịch vụ Docker miễn phí, health `/health`, tự deploy mỗi khi có commit mới trên nhánh `main` (`autoDeployTrigger: commit`). GitHub Actions vẫn chạy kiểm tra độc lập nhưng không chặn triển khai.
4. Sau khi deploy thành công, lấy URL HTTPS từ dashboard của dịch vụ. Không có URL hosting cố định nào được tạo chỉ bằng việc push GitHub.

Gói miễn phí có thể ngủ khi không dùng. Filesystem không bền vững: database có thể mất khi restart hoặc redeploy. Không nhập dữ liệu quan trọng lên bản demo.

Muốn giữ SQLite, cần chọn dịch vụ có persistent disk, mount ví dụ `/var/data`, rồi đặt `SMART_DRL_DB=/var/data/drl-buddy.db`. Persistent disk có thể yêu cầu trả phí. Không có dịch vụ trả phí nào được tự động tạo trong cấu hình này. Sao lưu database định kỳ. Chỉ chạy một instance với thiết kế SQLite hiện tại.

## Docker trên máy/VPS

```bash
docker build -t drl-buddy .
docker run --rm -p 8000:8000 -e SMART_DRL_DB=/var/data/drl-buddy.db -v drl-buddy-data:/var/data drl-buddy
```

## Cảnh báo trước khi dùng thật

Hồ sơ, tiến độ và lịch học đã tách theo tài khoản; dữ liệu legacy chưa rõ chủ cần nhập lại JSON một lần sau đăng nhập. Danh mục hoạt động/bài đăng vẫn dùng chung. Một số endpoint thay đổi dữ liệu/cấu hình chưa có kiểm tra quyền quản trị. Public demo chỉ dùng dữ liệu giả hoặc công khai. Cần bổ sung phân quyền cho API quản trị, rate limiting và bảo vệ cấu hình trước khi vận hành nhiều người dùng thật.

Google OAuth có thể cần thêm domain hosting vào danh sách cho phép. Cấu hình bí mật chỉ thực hiện ngoài repo sau khi bảo vệ quyền quản trị. OCR hoặc tự động hóa trình duyệt tùy chọn có thể cần thư viện hệ thống riêng; Dockerfile cơ bản chưa cài Tesseract/Playwright.

## Thu thập nhanh

Giao diện tạo job qua `POST /api/v1/crawler/jobs`, đọc tiến độ bằng `GET /api/v1/crawler/jobs/{id}`. Mỗi lượt lấy trang mới nhất, tối đa 10 bài mỗi nguồn, tối đa hai nguồn chạy đồng thời. Nguồn Toán bỏ qua URL đã lưu trước khi tải trang chi tiết; các nguồn khác bỏ qua URL đã lưu trước khi ghi vào database. Pipeline lọc/phân tích/ước tính điểm cũ được giữ nguyên. Endpoint đồng bộ `/api/v1/crawler/run` cũ vẫn còn để tương thích.

Mỗi nguồn có ngân sách mạng mềm 30 giây, timeout kết nối tối đa 4 giây và đọc tối đa 8 giây cho mỗi request. Request đang chạy hoặc DNS vẫn có thể vượt ngân sách; đây không phải cam kết toàn bộ job kết thúc trong 30 giây. Khi nguồn lỗi, giữ dữ liệu đã lấy được và hiện lỗi theo nguồn.

Job ở bộ nhớ tiến trình, phù hợp một instance/worker. Chuyển trang trong cùng tab trình duyệt vẫn tiếp tục theo dõi job. Restart/redeploy làm mất tiến độ job trong bộ nhớ, không xóa bản ghi SQLite đã commit (trừ giới hạn filesystem tạm của gói hosting). Nếu mở rộng nhiều worker, cần job queue và kho trạng thái dùng chung thay cho bộ nhớ hiện tại.

## Google Sign-In không mất Client ID sau deploy

Đặt `GOOGLE_CLIENT_ID` trong Render > dịch vụ > Environment, giá trị là OAuth Client ID loại Web có đuôi `.apps.googleusercontent.com`. Không dùng Client Secret. Backend ưu tiên biến này cho cả `/auth/config` và xác minh token `/auth/google`. Cấu hình qua UI vẫn được hỗ trợ khi biến môi trường chưa được đặt, nhưng lưu trong SQLite tạm có thể mất sau deploy.

Trong Google Cloud > OAuth client, thêm origin HTTPS chính xác của website vào Authorized JavaScript origins, không có path hoặc dấu `/` cuối. Không đưa Client Secret hay access token vào repo. Khi GOOGLE_CLIENT_ID được quản lý bằng biến môi trường, UI không thể ghi đè bằng ID khác.

## SQLite toàn ứng dụng và backup

Xem [SQLITE_STORAGE.md](SQLITE_STORAGE.md) cho sơ đồ bảng, công cụ `scripts/manage_database.py init/status/backup`, và `docker compose up -d --build` với named volume. Dùng SQLite Backup API khi app đang chạy, không copy riêng `.db` bỏ sót WAL. Compose tạo volume mới rỗng và không tự nhập dữ liệu cũ; không dùng `down -v` nếu cần giữ dữ liệu. Không có thay đổi tự động sang gói Render trả phí.

## Dữ liệu học tập riêng theo tài khoản

Xem [ACCOUNT_ACADEMIC_SCOPE.md](ACCOUNT_ACADEMIC_SCOPE.md) cho migration giữ nguyên legacy, nhập lại JSON một lần, cookie khách, kiểm thử và luồng extension. Dùng cùng file `SMART_DRL_DB` trên persistent disk; thay đổi này không tự cấp hoặc nâng gói hosting.
