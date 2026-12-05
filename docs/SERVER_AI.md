# AI do máy chủ quản lý

## Thiết lập dành cho chủ website

Đặt biến môi trường trong dịch vụ chạy backend (ví dụ mục Environment trên Render), rồi triển khai/khởi động lại. Không gửi khóa trong chat, không commit khóa vào Git.

| Biến | Ý nghĩa |
| --- | --- |
| `DRL_AI_PROVIDER` | `GEMINI` (mặc định), `OPENROUTER`, hoặc `LOCAL` |
| `DRL_AI_API_KEY` | Khóa phía máy chủ cho nhà cung cấp đã chọn |
| `DRL_AI_MODEL` | Tùy chọn. Mặc định `gemini-2.5-flash` với Gemini hoặc `google/gemini-2.5-flash` với OpenRouter |

Để tương thích môi trường triển khai, nếu không có `DRL_AI_API_KEY`, backend có thể dùng `GEMINI_API_KEY` hoặc `OPENROUTER_API_KEY` tương ứng. Không đọc khóa từ trình duyệt, request body hay tham số URL. `LOCAL` là tra cứu/phân tích cục bộ, được ghi nhãn rõ là không dùng mô hình AI.

**Người dùng không cần cấu hình gì.** Mục AI trong Cài đặt chỉ giải thích tính năng và hiển thị trạng thái cấu hình. `GET /api/v1/chat/config` chỉ trả `ready`, `mode`, `managed_by`; không trả khóa, tên mô hình hay endpoint tùy chỉnh. `ready` nghĩa là cấu hình có đủ trường hợp lệ, không phải kết quả gọi thử nhà cung cấp.

`POST /chat` chỉ cần `scope` và `messages`. Các trường AI từ client cũ bị bỏ qua, không thể đổi cấu hình máy chủ. `/ingest` cũng chỉ nhận nội dung/link, lựa chọn AI nằm hoàn toàn phía máy chủ. Khi chưa cấu hình, chat báo rõ cần quản trị viên kết nối; phân tích bài đăng vẫn có bộ NLP Local dự phòng và không đòi khóa của người dùng.

## Chuyển đổi từ bản cũ

Bản cũ lưu tùy chọn AI trong `drl_settings.ai`. Khi đọc cài đặt UI, bản mới loại bỏ trường này khỏi localStorage, giữ các tùy chọn giao diện khác. **Không tải khóa cũ lên máy chủ, không tự chuyển khóa cá nhân thành khóa dùng chung.** Chủ website phải tự đặt khóa máy chủ bằng kênh quản trị an toàn.

## Bảo vệ hạn mức

- Cùng giới hạn cho chat và yêu cầu phân tích dùng AI: 12 yêu cầu/phút theo địa chỉ client mà backend thấy, tối đa 120 yêu cầu/giờ trên một tiến trình.
- Không tin tùy tiện `X-Forwarded-For` do client gửi. Proxy có thể khiến nhiều người dùng chia sẻ giới hạn này.
- Tối đa 4 lệnh gọi nhà cung cấp chat đồng thời; chat có giới hạn lịch sử/ngữ cảnh/đầu ra, timeout kết nối/đọc 4/35 giây và không tự thử lại.
- Giới hạn hiện ở bộ nhớ, reset khi khởi động lại; triển khai nhiều worker/instance cần bộ giới hạn dùng chung. Đây không phải tường chống lạm dụng hoàn chỉnh. Nên đặt thêm giới hạn chi tiêu/quota tại nhà cung cấp và gateway/rate limit bên ngoài nếu mở rộng công khai.
- Đóng chat không hủy yêu cầu đã gửi; Dừng chỉ dừng chờ ở trình duyệt, không bảo đảm nhà cung cấp không tính phí.
- Không thực hiện cuộc gọi kiểm tra AI trả phí khi mở trang/chat hoặc đọc trạng thái cấu hình.

## Kiểm thử

`tests/test_buddy_chat.py` kiểm tra khóa/mô hình/provider chỉ từ môi trường, client không override được, trạng thái công khai không lộ bí mật, thiếu cấu hình, Local, lỗi provider được làm sạch, giới hạn lượt, chat chỉ đọc và cấu hình máy chủ cho ingest. Tất cả dùng mock/temp DB, không gọi AI thật.
