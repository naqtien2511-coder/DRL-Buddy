# ĐRL Buddy - Nhóm 7: Ngũ Long Công Tử

🌐 **Website:** [https://drl-buddy.onrender.com/](https://drl-buddy.onrender.com/)

Trợ lý hoạt động và điểm rèn luyện: React 18/Vite + FastAPI + SQLite.
Điểm dự kiến chỉ mang tính tham khảo, không thay thế điểm chính thức của nhà trường.

## Báo cáo và tài liệu

- [Báo cáo cuối kỳ — Nhóm 7 (PDF)](Final%20Report/DRL_Buddy_Report_Group_7.pdf).
- [Minh chứng thực nghiệm trong báo cáo](evidence/README.md): log gốc, benchmark và giới hạn của kết quả đánh giá.
- [Mục lục tài liệu kỹ thuật](docs/README.md): triển khai, dữ liệu, quy chế, thuật toán và tiện ích Chrome.

## Cấu trúc chính

| Thư mục | Nội dung |
| --- | --- |
| `frontend/` | Giao diện React/Vite của website |
| `backend/` | API FastAPI và các dịch vụ web |
| `drl/` | Xử lý dữ liệu, NLP, tính điểm và lập lộ trình |
| `chrome_plugin/` | Tiện ích Chrome hỗ trợ nhập dữ liệu |
| `tests/`, `devtests/` | Kiểm thử logic, tích hợp và giao diện |
| `Final Report/` | Báo cáo cuối kỳ của Nhóm 7 (PDF) |
| `docs/` | Tài liệu sử dụng, kỹ thuật và vận hành |
| `evidence/` | Kết quả thực nghiệm gốc phục vụ báo cáo |

## Chạy tại máy

Yêu cầu Python 3.11+ và Node.js 22.

```bash
pip install -r requirements.txt
npm ci --prefix frontend
npm run build --prefix frontend
python -m backend.start
```

Mở http://localhost:8000. API docs: `/api/v1/docs`; health: `/health`.
Database mới được tạo rỗng, không kèm thông tin sinh viên, tài khoản hay dữ liệu cá nhân từ môi trường phát triển.
Có thể nhập dữ liệu của bạn qua luồng đồng bộ trong ứng dụng sau khi xem lưu ý bảo mật dưới đây.

## Chức năng

- Tổng quan và dự báo điểm ĐRL.
- Thu thập bài đăng công khai từ 7 nguồn tự động, gồm [Thư viện HCMUS](https://glib.hcmus.edu.vn/vi/news), và nhập nội dung hoạt động.
- Kho hoạt động dạng bản tin: ảnh gốc khi có, điểm có điều kiện nổi bật, check nhanh trên mọi thẻ; chi tiết chia poster/nội dung–ghi nhận. Quy chế có cột điểm và bảng GPA dễ tra cứu. Xem [quy chế và giới hạn tính điểm](docs/OFFICIAL_REGULATION.md) và [nguồn Thư viện](docs/LIBRARY_EDITORIAL_WAREHOUSE.md).
- Thanh mục tiêu hồ sơ: lưu khai báo → cuộn tới thanh → animation cộng/trừ; không sửa điểm đồng bộ. Xem [chính sách tính điểm](docs/PROFILE_GOAL_PDF_SCORING.md).
- Lịch học, quy chế và lộ trình theo thời gian/công sức; giải thích kết luận trước, công thức thu gọn, cảnh báo thời lượng nhiều ngày. Xem [cách tính chi phí và điều kiện điểm hoạt động](docs/ROUTE_CAREER_TOURNAMENT_REFRESH.md).
- **Hành trình Nhà → Trường → Sự kiện**: phương tiện chọn trong web, cơ sở NVC đổi được, tính giờ đi từ thời lượng tự nhập, cảnh báo chặng đi trùng lịch và xuất `.ics`. Không giả lập traffic/ETA; địa chỉ không gửi lên backend, chỉ chia sẻ với Maps khi đồng ý và bấm mở. Xem [hướng dẫn và giới hạn riêng tư](docs/JOURNEY_PLANNER.md).
- Benchmark TF-IDF + LinearSVC so với từ khóa.
- Tài khoản, cấu hình và tiện ích Chrome trong `chrome_plugin/`.

## Triển khai và cập nhật

Xem [hướng dẫn triển khai](docs/DEPLOY.md). Cấu hình AI do chủ máy chủ quản lý theo [hướng dẫn AI máy chủ](docs/SERVER_AI.md); người dùng không cần nhập API key hoặc chọn mô hình. GitHub Actions kiểm tra build và một nhóm test hồi quy khi push lên `main` hoặc tạo pull request.
`Dockerfile` build giao diện và chạy backend cùng một origin. GitHub Pages không chạy được backend này.

## Dữ liệu và bảo mật

Đây là MVP dùng một file SQLite, nhưng hồ sơ, tiến độ, lịch học và đánh dấu tham gia đã được tách riêng theo tài khoản đăng nhập. Đăng nhập rồi nhập JSON để lưu/khôi phục cho tài khoản đó; dữ liệu legacy chưa rõ chủ cần nhập lại một lần, không tự nhận theo MSSV. Danh mục bài đăng/hoạt động vẫn dùng chung. Một số API sửa danh mục/cấu hình chưa yêu cầu quyền quản trị. **Không dùng bản public cho dữ liệu sinh viên thật hoặc khóa AI thật trước khi bảo vệ các API quản trị, HTTPS và ổ lưu trữ bền vững.** Xem [phạm vi tài khoản](docs/ACCOUNT_ACADEMIC_SCOPE.md).

Không commit `.env`, private key, SQLite, phiên đăng nhập hoặc bản chụp portal thật. Lịch sử Git cũ và các fixture portal có dữ liệu thật không nằm trong bản xuất bản ban đầu.

## Kiểm thử

```bash
pip install -r requirements-dev.txt
node --test tests/*.test.mjs
python -m pytest tests/test_activity_overview.py tests/test_verification_consistency.py tests/test_dashboard_participation_counts.py tests/test_registration_links.py -q
```

Đây là nhóm hồi quy chọn lọc, không phải tuyên bố toàn bộ test của dự án đều đạt.

## Cập nhật nguồn RSS

Nguồn RSS Toán – Tin đã gỡ khỏi **tự quét**, vẫn cho phép nhập thủ công. RSS giữ ảnh gốc, nhập lại bổ sung ảnh cho bài cũ mà không tạo trùng; thiếu ảnh có thể đối chiếu theo tiêu đề với bài chính thức. [Phạm vi và kiểm chứng RSS/ảnh](docs/RSS_MEDIA_IMPORT.md). Bài, điểm và trạng thái tham gia đã lưu được giữ nguyên.
