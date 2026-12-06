# SQLite lưu trữ toàn bộ dữ liệu ĐRL Buddy

Ứng dụng dùng **một file SQLite**, không phải database trong trình duyệt. Cấu hình cũ và dữ liệu đã có được giữ nguyên; không tạo database thứ hai cho avatar.

## Dữ liệu đã được lưu

| Nhóm | Bảng |
|---|---|
| Tài khoản, mật khẩu đã băm, liên kết Google, cấu hình avatar | `users` (`avatar_config`) |
| Phiên đăng nhập | `sessions` |
| Cấu hình server | `app_settings` |
| Hồ sơ học kỳ, tên, khoa, điểm, mục tiêu | `StudentProfile` |
| Nguồn thu thập, bài đăng thô, hoạt động | `Sources`, `SourcePosts`, `Activities` |
| Đánh dấu đã tham gia | `StudentActivityDone` |
| Khung tiêu chí và tiến độ đồng bộ | `DRLCriteria`, `StudentCriterionProgress` |
| Thời khóa biểu / lịch cá nhân | `StudentSchedule` |
| Nhật ký thao tác và kết quả phân tích AI | `AuditLogs`, `AIAnalyses` |

**Phạm vi theo tài khoản:** hồ sơ, điểm/tiến độ, mục tiêu, lịch học, đánh dấu tham gia và lịch sử đồng bộ có `owner_key` riêng theo phiên đăng nhập; avatar vẫn gắn với tài khoản. Các tài khoản dùng cùng MSSV không ghi đè nhau. Dữ liệu cũ chưa rõ chủ sở hữu được giữ nguyên trong phạm vi legacy, không tự gán; đăng nhập rồi nhập lại JSON một lần. Dữ liệu khách gắn với cookie trình duyệt (30 ngày), không tự chuyển vào tài khoản. Hoạt động/bài đăng và khung tiêu chí chính thức vẫn là danh mục chung. Các API quản trị danh mục/cấu hình cần được bảo vệ riêng trước khi mở public. Tùy chọn giao diện phía trình duyệt, bản nháp chưa Lưu, lịch sử chat tạm thời và tiến độ crawler đang chạy không nằm trong các bảng nghiệp vụ trên; tiến độ job trong bộ nhớ có thể mất khi restart. Không lưu mật khẩu cổng trường. SQLite/backup chưa được mã hóa ở mức file: cần mã hóa ổ đĩa nếu dữ liệu nhạy cảm.

## Khởi tạo và kiểm tra

Mặc định: `data/smart_drl_mvp.db`. Đường dẫn cấu hình bằng `SMART_DRL_DB`; **giữ nguyên đường dẫn hiện tại nếu muốn dùng lại dữ liệu cũ**.

```bash
python scripts/manage_database.py init
python scripts/manage_database.py status

# Hoặc chỉ định một file trên ổ đĩa bền vững:
python scripts/manage_database.py init --db /var/data/drl-buddy.db
python scripts/manage_database.py status --db /var/data/drl-buddy.db
```

`init` tạo/migrate cả schema nghiệp vụ và auth trong cùng file; không xóa bảng, không seed dữ liệu sinh viên/demo. Production entrypoint `python -m backend.start` gọi cùng bộ khởi tạo. Lệnh `status` chỉ trả đường dẫn, trạng thái kiểm tra và số dòng từng bảng; không xuất nội dung tài khoản/session/cài đặt bí mật. Đặt quyền truy cập thư mục DB phù hợp (ví dụ `chmod 700 /var/data` cho tài khoản chạy ứng dụng) trước khi vận hành thật.

## Docker giữ database qua restart/recreate

```bash
docker compose up -d --build
docker compose exec buddy python scripts/manage_database.py status
```

`compose.yaml` mount named volume `buddy-data` tại `/var/data`; app dùng `/var/data/drl-buddy.db`. Web chỉ bind `127.0.0.1:8000` trên host, phù hợp reverse proxy HTTPS khi triển khai VPS. Cấu hình không tự tạo hosting hoặc tài nguyên trả phí.

- Volume mới bắt đầu rỗng, **không tự nhập** `data/smart_drl_mvp.db` trên host. Muốn mang dữ liệu cũ sang, tạo backup nhất quán rồi nạp vào volume trong lúc dịch vụ đã dừng; giữ bản sao cũ cho tới khi kiểm tra xong.
- `docker compose down` giữ volume; **không dùng `docker compose down -v`** nếu còn cần dữ liệu.
- Một instance / một worker cho thiết kế SQLite và job queue hiện tại. Không đặt file SQLite lên network filesystem.

## Sao lưu toàn bộ dữ liệu, kể cả committed WAL

```bash
python scripts/manage_database.py backup backups/buddy-2026-11-30.sqlite
# hoặc với một file cụ thể
python scripts/manage_database.py backup /safe/backups/buddy-2026-11-30.sqlite --db /var/data/drl-buddy.db

# Trong container, ghi snapshot vào volume rồi chép ra nơi an toàn:
docker compose exec buddy python scripts/manage_database.py backup /var/data/backups/buddy-2026-11-30.sqlite
docker compose cp buddy:/var/data/backups/buddy-2026-11-30.sqlite ./buddy-2026-11-30.sqlite
```

Sử dụng SQLite Backup API, không sao chép riêng file `.db` đang chạy: các thay đổi đã commit còn trong WAL cũng được đưa vào snapshot, dữ liệu chưa commit không được lấy. Snapshot được `quick_check`, công bố nguyên tử sau khi hoàn tất và đặt quyền file `0600`. Lệnh từ chối ghi đè backup sẵn có hoặc ghi vào file DB/sidecar đang dùng. Thư mục `backups/`, file `.db`/`.sqlite` và sidecar bị loại khỏi Git, public export và Docker image. **Không upload backup lên repo hoặc gửi công khai:** nó chứa tài khoản, session, cài đặt và dữ liệu học tập.

Sao lưu ra máy/ổ đĩa độc lập, không chỉ giữ trên cùng volume. Khôi phục chỉ khi đã dừng hoàn toàn ứng dụng: giữ lại bản hiện tại, thay file DB bằng snapshot đã kiểm tra, không dùng lại `-wal`/`-shm` cũ, rồi khởi động và kiểm tra `status`. Không khôi phục vào file đang mở bởi tiến trình khác.

## Render

`render.yaml` vẫn giữ gói demo miễn phí. Filesystem gói miễn phí là tạm thời: **thêm SQLite vào code không làm dữ liệu sống qua redeploy**. Muốn lưu bền vững cần persistent disk ở dịch vụ hỗ trợ, mount ví dụ `/var/data` và đặt `SMART_DRL_DB=/var/data/drl-buddy.db`. Disk có thể phát sinh phí; repo không tự chuyển gói hay tạo disk.

## Kiểm thử

`tests/test_sqlite_storage.py` dùng database tạm: schema trống/idempotent; lưu đủ bảng ứng dụng, khởi tạo lại từ tiến trình Python mới; kiểm tra password/session/avatar vẫn đúng; snapshot có committed WAL nhưng không có transaction chưa commit; quyền backup, không ghi đè, không tự tạo DB bị thiếu khi kiểm tra/sao lưu; CLI hoạt động từ thư mục ngoài dự án. Không chạm database sinh viên đang dùng.
