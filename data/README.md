# Thư mục dữ liệu SQLite

`smart_drl_mvp.db` là database toàn ứng dụng: tài khoản/session/avatar, hồ sơ/điểm/mục tiêu, nguồn/bài đăng/hoạt động, tiêu chí/tiến độ, lịch, nhật ký và kết quả phân tích AI.

```bash
python scripts/manage_database.py init
python scripts/manage_database.py status
python scripts/manage_database.py backup backups/buddy-2026-11-30.sqlite
```

Production tự khởi tạo schema qua `python -m backend.start`, không seed dữ liệu sinh viên/demo. Giao diện Streamlit cũ có thể seed dữ liệu `[DEMO]` khi database mới.

Đặt `SMART_DRL_DB=/duong/dan/ben-vung/drl-buddy.db` để chọn file khác. Docker Compose cung cấp volume bền vững; Render free không bảo đảm giữ file qua redeploy. Database và backup là dữ liệu riêng tư, không đưa lên Git. Xem `docs/SQLITE_STORAGE.md` để triển khai và sao lưu đúng với WAL.
