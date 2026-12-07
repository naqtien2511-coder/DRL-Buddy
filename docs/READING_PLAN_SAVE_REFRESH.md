# Bản sửa bốn giao diện: đọc gọn, lộ trình nhất quán, lưu rồi xem animation

## 1. Phân bổ điểm

- Đổi tên thành **Điểm dự kiến theo phần**, đúng với5 phần nội dung của PDF; không gọi TC_1…TC_5 là13 tiêu chí chi tiết.
- Hai thẻ ngắn: **Cán bộ lớp** và **Điểm trừ**. Khoản đã tính ghi **Đã tính trong điểm gốc · không trừ lại**, không còn tiêu đề gây nhầm “chưa áp dụng”.
- Trần điểm/công thức/xác minh vào **Cách tính & giới hạn**. Chi tiết từng khoản khai báo mở khi cần. Cảnh báo giới hạn xếp loại do kỷ luật vẫn hiện bên ngoài.

## 2. Vì sao ba thẻ cũ bằng0?

Có hai vấn đề riêng:

1. Giao diện gửi `lambda_time=1`, `lambda_distance=0.5` thay vì mặc định backend `0.01`, `0.02` **điểm/phút**. Ví dụ hoạt động120 phút +15 phút đệm, độ khó2, cùng cơ sở: điểm5 − (135×0.01 +2×0.3)=NET3.05; trọng số cũ1 làm NET âm rất lớn. Trường hợp diễn ra nhiều ngày còn có chi phí cao hơn; không được sửa thời gian thành ngắn chỉ để làm đẹp NET.
2. Các thẻ phía trên lấy tập NET, nhưng danh sách bên dưới lấy đường GROSS. NET có thể rỗng, trong khi GROSS vẫn có3 hoạt động. Số0 không phải số hoạt động của danh sách đang xem.

### Bản mới

- Dùng cùng mặc định với `drl.config.COST_PARAMS_DEFAULT`:0.01 điểm/phút thời gian,0.02 điểm/phút di chuyển,0.3 điểm/đơn vị công sức. Input trọng số hỗ trợ bước0.001. API từ chối chi phí/ngân sách âm và số không hữu hạn.
- Cơ sở chính dùng mã NVC; chuẩn hóa tên Nguyễn Văn Cừ/NVC để không bị tính nhầm45 phút di chuyển cùng cơ sở.
- Hai cách xem rõ ràng: **Vừa ngân sách** (mặc định, NET tham lam) / **Ưu tiên điểm** (GROSS, so sánh không áp ngân sách thời gian/công sức).
- API trả danh sách NET thật, không chỉ tên và số lượng. Các thẻ chính luôn tính từ chính danh sách đang xem: số hoạt động, điểm tối đa dự kiến, thời gian và số trùng lịch học bị loại. Điểm hiển thị lấy quy đổi đã đánh giá, không lấy số4 cũ trong DB khi mục PDF là5.
- Không có lựa chọn NET: bỏ hàng ba số0; hiện lời giải thích và cho xem phương án ưu tiên điểm nếu có. Lý do loại cụ thể nằm trong phần mở rộng. Không bịa kết quả dương hoặc giấu trường hợp không có lời giải.
- NET vẫn là heuristic, **không bảo đảm tối ưu toàn cục**. Kiểm tra thêm thời gian di chuyển/đệm giữa hai hoạt động được chọn, không chỉ kiểm tra đè giờ.
- Kết quả có chuyển động xuất hiện theo thứ tự, cuộn tới kết quả, biểu tượng bận. Tôn trọng reduced-motion/tắt chuyển động. Khi sửa tham số mà chưa tính lại có nhắc số liệu đang cũ.

## 3. Lưu → cuộn → thanh điểm mới đổi

- Thanh giữ **kết quả lần lưu trước** khi nhập/sửa khai báo. Có nhắc thay đổi chưa lưu.
- Sau API lưu thành công, cuộn đến thanh, đợi thanh ở trong vùng nhìn và cuộn ổn định, rồi mới đổi mục tiêu animation. Dùng requestAnimationFrame kiểm tra vị trí, không đoán bằng một timeout cố định.
- Focus đến vùng điểm bằng `preventScroll`; reduced-motion/cuộn tắt chuyển động vẫn đến đúng vùng nhưng bỏ nội suy trang trí.
- Dữ liệu trả từ server là nguồn kết quả sau lưu (kể cả trần phần4). Refetch dashboard không unmount thanh; không chạy lại animation từ điểm nền khi dữ liệu về.
- Lưu lỗi không đổi thanh/không cuộn. Khóa form khi đang lưu; hủy chờ cuộn khi rời trang. Không sửa điểm nền thành tổng đã điều chỉnh, không cộng lại khoản đã tính.

## 4. Kho: đọc theo thứ tự, đúng phân cấp quy chế

Đã đọc đủ4 phần trích xuất PDF1028/2020 và sửa đổi2739/2023:
https://hcmus.edu.vn/wp-content/uploads/2026/06/QD-1028-2739-QC-DRL-2020_2023.pdf

Phụ lục tr.9 ghi Tiêu chí3; tr.10 tiếp tục mục1.9. Chính xác:

**Phần1: Tham gia học tập và nghiên cứu khoa học → Tiêu chí3: Sự chủ động tham gia nghiên cứu khoa học và các hoạt động học thuật ngoại khóa → Mục1.9: +5 điểm/hoạt động.**

- `TC_1` vẫn là mã lưu **phần1**, không đổi sang TC_3 chỉ vì mục này thuộc **tiêu chí3**. Thêm metadata riêng: `part_number`, `part_title`, `criterion_number(s)`, `criterion_title(s)`; không phá dữ liệu đồng bộ cũ.
- `rule_context` bao phủ toàn bộ mã quy chế tham chiếu. Mục3.3/3.4 ở vùng tiêu đề chung tiêu chí5–6 và3.14 trải nhiều tiêu chí: không tự bịa một tiêu chí duy nhất. Mục4.7 nằm dưới tiêu chí10 theo chính bảng PDF, dù tên tiêu chí không trực quan với công tác cán bộ.
- Bổ sung nhận diện chuyên đề toán/xác suất/thống kê/AI từ tiêu đề và nội dung liên quan. Không dùng tên đơn vị “Đại học Khoa học Tự nhiên” làm bằng chứng mọi workshop đều học thuật.
- Thứ tự quy tắc cụ thể trước chung: tuyên truyền HIV/AIDS/pháp luật phù hợp4.6 (+10), cuộc thi khoa học chính trị3.1 theo cấp, không nhầm thành cuộc thi học thuật1.6 hoặc workshop1.9 chỉ vì từ “khoa học”. Hội thao thể thao không nhầm hội thảo học thuật. Vai trò đại biểu quốc tế tự ứng tuyển không tự coi là người nghe seminar thông thường.
- Mọi hàng trong Kho được đọc lại bằng chính sách mới khi trả API, không cần giữ các số mặc định3–5 lịch sử. Hoạt động chưa rõ căn cứ/vai trò vẫn ghi **Chưa đủ căn cứ**, không ép tất cả thành5 điểm. Bài recap/tri ân/tin thành tích không tự tạo quyền hưởng điểm cho người đọc. Không rewrite DB hoặc công nhận minh chứng thay trường.
- Chi tiết mới: **01 thông tin chính** (thời gian/địa điểm/mức điểm) → **02 nội dung & chuẩn bị** → **03 ghi nhận tham gia**. Hạn đăng ký chỉ hiện nếu có. Căn cứ dài và các trường xác minh thu gọn; liên kết PDF tại mục1.9 trỏ thẳng tr.10.
- Mức+5 ở1.9 là mức quy chế khi đủ điều kiện, không phải cam kết cá nhân đã được duyệt. Cảnh báo và yêu cầu minh chứng vẫn giữ ở phần điều kiện.

## Kiểm tra

- Production build và compile Python: đạt; vẫn có cảnh báo kích thước bundle sẵn có.
- Nhóm Python trong CI mở rộng: **198 đạt**; toàn bộ Node: **57 đạt**.
- Toàn bộ Python: **367 đạt,7 lỗi cũ** ở parser ngày/thời lượng, crawler gate và các bài kiểm tra lộ trình ngày cố định. Không tuyên bố full suite xanh.
- `reading_plan_refresh_test.cjs`: dùng bộ tính điểm/chi phí/serializer Python thật với dữ liệu tổng hợp, intercept API trình duyệt. Đạt: mặc định trọng số, NET2/GROSS3 và chỉ số khớp danh sách, empty NET không hàng ba số0, animation, phần phân bổ gọn, quy chế1.9/tiêu chí3/phần1, đọc gọn, sáng/tối320–1440px.
- `profile_score_animation_test.cjs`: đạt đúng thứ tự save/scroll/animation, giữ điểm khi sửa/lưu lỗi, refetch không remount, nền không đổi, trần phần4, included, nền trống, lặp lưu, mobile, reduced-motion và settings tắt chuyển động.
- Hồi quy `profile_adjustments_redesign_test.cjs`, `warehouse_pdf_scoring_test.cjs`, `account_compact_sync_test.cjs`, `disclosure_sync_polish_test.cjs`: đạt. Các request ghi trình duyệt đều fixture, không sửa hồ sơ thật.
- Chưa xác minh Windows native, Safari hoặc deployment bên ngoài. Không đưa DB, session hoặc ảnh chụp dữ liệu thật vào bản xuất bản.
