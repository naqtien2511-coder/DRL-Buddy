# ĐRL Buddy

Trợ lý hoạt động và điểm rèn luyện: React 18/Vite + FastAPI + SQLite.
Điểm dự kiến chỉ mang tính tham khảo, không thay thế điểm chính thức của nhà trường.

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
- Thu thập bài đăng công khai và nhập nội dung hoạt động.
- Kho hoạt động, tóm tắt từ nội dung đã lưu, nguồn gốc và cập nhật tham gia.
- Lịch học, quy chế và lộ trình theo thời gian/công sức.
- Benchmark TF-IDF + LinearSVC so với từ khóa.
- Tài khoản, cấu hình và tiện ích Chrome trong `chrome_plugin/`.

## Triển khai và cập nhật

Xem [hướng dẫn triển khai](docs/DEPLOY.md). Cấu hình AI do chủ máy chủ quản lý theo [hướng dẫn AI máy chủ](docs/SERVER_AI.md); người dùng không cần nhập API key hoặc chọn mô hình. GitHub Actions kiểm tra build và một nhóm test hồi quy khi push lên `main` hoặc tạo pull request.
`Dockerfile` build giao diện và chạy backend cùng một origin. GitHub Pages không chạy được backend này.

## Dữ liệu và bảo mật

Đây là MVP dùng database chung. Đăng nhập hiện chưa bảo đảm cô lập hồ sơ, lịch và hoạt động theo từng người dùng. Một số API sửa dữ liệu/cấu hình chưa yêu cầu quyền quản trị. **Không dùng bản public cho dữ liệu sinh viên thật hoặc khóa AI thật trước khi bổ sung phân quyền và cô lập dữ liệu.**

Không commit `.env`, private key, SQLite, phiên đăng nhập hoặc bản chụp portal thật. Lịch sử Git cũ và các fixture portal có dữ liệu thật không nằm trong bản xuất bản ban đầu.

## Kiểm thử

```bash
pip install -r requirements-dev.txt
python -m pytest tests/test_activity_overview.py tests/test_verification_consistency.py tests/test_dashboard_participation_counts.py tests/test_registration_links.py -q
```

Đây là nhóm hồi quy chọn lọc, không phải tuyên bố toàn bộ test của dự án đều đạt.
