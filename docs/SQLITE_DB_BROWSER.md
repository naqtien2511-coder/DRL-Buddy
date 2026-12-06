# Xem dữ liệu đăng nhập bằng DB Browser for SQLite

## 1. Hiểu đúng database của ĐRL Buddy

- SQLite là một file trên **máy chạy backend**, không phải database tự nằm trong trình duyệt.
- Mặc định file là `data/smart_drl_mvp.db` trong thư mục dự án. Nếu đặt biến môi trường `SMART_DRL_DB`, ứng dụng dùng đường dẫn đó thay cho mặc định.
- Đăng nhập không tạo một file database mới. Tài khoản được lưu trong `users`, phiên đăng nhập trong `sessions`; dữ liệu học tập gắn với tài khoản bằng `owner_key = user:<id>`.
- Chỉ đăng nhập chưa có nghĩa đã có hồ sơ sinh viên: người dùng cần **Lưu hồ sơ** hoặc nhập JSON sau khi đăng nhập. Những lần sau đăng nhập đúng tài khoản sẽ đọc lại dữ liệu đã lưu, miễn là backend vẫn dùng cùng database và file chưa mất.
- Dữ liệu khách và dữ liệu legacy không tự chuyển vào tài khoản.

## 2. Xác định đúng file trước khi mở

Chạy tại thư mục dự án, trong cùng môi trường/cấu hình với backend:

```bash
python scripts/manage_database.py status
```

Đọc đường dẫn database và số dòng từng bảng trong kết quả. Nếu backend chạy trong container, chạy lệnh trong container; terminal trên máy host có thể có cấu hình khác.

Nếu chạy local lần đầu và chưa có database:

```bash
python scripts/manage_database.py init
```

Lệnh init tạo/migrate cấu trúc, không tự tạo tài khoản hay hồ sơ sinh viên.

## 3. Mở an toàn trong DB Browser

Nên xem một bản sao lưu nhất quán thay vì sửa file backend đang dùng:

```bash
python scripts/manage_database.py backup backups/buddy-inspect.sqlite
```

Chọn tên backup khác nếu file đã tồn tại; công cụ không ghi đè backup cũ. Nếu dùng `--db`, chỉ định cùng file thực tế như backend, không tự tạo file trống khác.

1. Mở **DB Browser for SQLite**.
2. Chọn **Open Database**, không chọn New Database.
3. Chọn `backups/buddy-inspect.sqlite` vừa tạo (hoặc dùng tùy chọn mở chỉ đọc nếu mở file vận hành).
4. Tab **Database Structure** hiển thị danh sách bảng.
5. Tab **Browse Data**, chọn bảng ở danh sách **Table** để xem bản ghi.
6. Tab **Execute SQL** dùng để chạy các câu SELECT bên dưới.

Bản backup là ảnh chụp tại lúc tạo, không cập nhật theo lần đăng nhập sau. Muốn xem dữ liệu mới, tạo backup mới với tên khác rồi mở bản mới. Không copy riêng file .db đang chạy và bỏ qua WAL: thay đổi mới nhất có thể chưa nằm trong file chính.

## 4. Những bảng cần xem

| Mục cần kiểm tra | Bảng |
|---|---|
| Tài khoản, lần đăng nhập gần nhất | `users` |
| Hồ sơ, học kỳ, điểm và mục tiêu | `StudentProfile` |
| Tiến độ theo tiêu chí | `StudentCriterionProgress` |
| Lịch học/lịch cá nhân | `StudentSchedule` |
| Hoạt động đã tham gia | `StudentActivityDone` |
| Bài đăng, hoạt động dùng chung | `SourcePosts`, `Activities` |

Các câu chỉ đọc, chạy trên database của chính bạn:

```sql
-- Danh sách tài khoản, không lấy hash mật khẩu hay session token.
SELECT id, username, display_name, last_login
FROM users
ORDER BY id DESC;
```

```sql
-- Ghép hồ sơ với tài khoản qua owner_key, không ghép theo MSSV.
SELECT u.id AS user_id, u.username,
       p.student_id, p.semester, p.current_total_score, p.target_score
FROM users AS u
LEFT JOIN StudentProfile AS p
  ON p.owner_key = 'user:' || CAST(u.id AS TEXT)
ORDER BY u.id, p.semester;
```

Nếu tài khoản xuất hiện nhưng các cột hồ sơ đều NULL: tài khoản đó chưa có hồ sơ gắn với nó trong bản database/backup đang xem. Có thể chưa Lưu/nhập JSON khi đăng nhập, đang xem backup cũ, hoặc mở nhầm database. Không tự sửa owner_key để nhận dữ liệu cũ; đăng nhập tài khoản rồi nhập lại JSON nếu cần.

## 5. Khi website chạy trên hosting

Database local không tự đồng bộ với database của website đang deploy. DB Browser trên máy bạn không tự kết nối được file SQLite trên hosting chỉ bằng địa chỉ website. Người quản trị cần tạo backup ngay trên máy chủ/container dùng đúng cấu hình, rồi chuyển bản backup về máy qua phương thức quản trị an toàn.

Nếu hosting dùng filesystem tạm, database có thể mất sau restart/redeploy. Cần persistent disk/volume và cấu hình `SMART_DRL_DB` trỏ vào đó để lưu bền vững; lưu theo tài khoản không thay thế yêu cầu này. Không cần nâng cấp hay tạo dịch vụ trả phí chỉ để xem database local.

## An toàn

- Ưu tiên SELECT trên bản backup. Không chỉnh trực tiếp password_hash, sessions, owner_key hay cấu trúc bảng bằng DB Browser.
- Backup chứa dữ liệu riêng, tài khoản và session: không commit lên Git, không đưa vào thư mục public và không chia sẻ công khai.
- Không gửi ảnh chứa session token hoặc hash mật khẩu khi nhờ kiểm tra.
- Xem thêm [SQLITE_STORAGE.md](SQLITE_STORAGE.md) và [ACCOUNT_ACADEMIC_SCOPE.md](ACCOUNT_ACADEMIC_SCOPE.md).
