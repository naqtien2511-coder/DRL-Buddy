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

## Chẩn đoán không cần Render Shell

Gói Render Free không cần nâng cấp chỉ để đọc lỗi chat. Sau khi triển khai bản mới,
Hỏi Sóng hiển thị thông báo tiếng Việt theo mã HTTP nhà cung cấp. Yêu cầu thất bại
vẫn trả HTTP 502 từ backend (504 nếu timeout); số trong thông báo là **mã upstream**.
Header `X-AI-Error-Code` có mã ổn định. Render Logs có dòng cảnh báo dạng
`AI provider failure provider=GEMINI http_status=404 code=AI_MODEL_NOT_FOUND`.
Không ghi khóa, tên mô hình, URL yêu cầu, câu hỏi hay nội dung lỗi thô từ nhà cung cấp.

| Upstream | Mã chẩn đoán | Việc quản trị viên cần kiểm tra |
| --- | --- | --- |
| 400 | `AI_REQUEST_REJECTED` | Khóa, mô hình, định dạng/cấu hình yêu cầu; chưa đủ dữ kiện để kết luận khóa sai |
| 401 | `AI_AUTH_FAILED` | Thông tin xác thực của máy chủ |
| 402 | `AI_PAYMENT_REQUIRED` | Trạng thái thanh toán hoặc lựa chọn cấu hình khác; không tự bật billing |
| 403 | `AI_ACCESS_DENIED` | Quyền của khóa/dự án, điều kiện truy cập; không mặc định là cần thanh toán |
| 404 | `AI_MODEL_NOT_FOUND` | Mô hình hoặc đường dẫn API không khả dụng; kiểm tra `DRL_AI_MODEL` và hỗ trợ tạo nội dung trên dự án |
| 429 | `AI_QUOTA_LIMIT` | Giới hạn tốc độ hoặc quota; chờ trước khi thử lại, kiểm tra hạn mức nếu lỗi kéo dài |
| 5xx | `AI_PROVIDER_UNAVAILABLE` | Trạng thái dịch vụ nhà cung cấp; thử lại sau |
| Khác | `AI_PROVIDER_REJECTED` | Cấu hình và trạng thái dịch vụ; không hiển thị nội dung lỗi thô |

Mã 404 **không chứng minh cần bật billing hoặc nâng cấp Render**. Nhãn Free tier
cũng không bảo đảm mọi mô hình có quota. Giá trị mô hình mặc định trong ứng dụng
không bảo đảm còn được cung cấp ở mọi thời điểm: kiểm tra danh sách mô hình và
phương thức được hỗ trợ của nhà cung cấp trước khi đổi `DRL_AI_MODEL` trong
Environment, rồi Save/redeploy. Bản sửa không tự đổi mô hình, không lấy danh sách
mô hình khi mở chat, không thử lại tự động và không gọi AI để kiểm tra readiness.

Nếu khóa đã xuất hiện trong ảnh/chat, thu hồi tại nhà cung cấp rồi thay khóa mới
trong Environment. Không gửi khóa vào issue, log hoặc trò chuyện hỗ trợ.
