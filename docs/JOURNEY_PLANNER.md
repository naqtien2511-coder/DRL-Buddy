# Hành trình Nhà → Trường → Sự kiện

## Sử dụng

1. Mở **Hành trình di chuyển** ở sidebar; trên điện thoại mở **Thêm**. Có thể vào từ **Lập hành trình đến đây** trong chi tiết hoạt động hoặc từng hoạt động của Lộ trình tối ưu. Thời khóa biểu có lối tắt tương tự.
2. Nhập điểm xuất phát tại website, không cần chia sẻ trong chat. Có thể xin quyền lấy vị trí thiết bị; tọa độ là vị trí thiết bị, không được mặc định xem là nhà.
3. Mặc định ghé cơ sở **Nguyễn Văn Cừ**. Đổi sang Linh Trung, nhập địa chỉ trường khác, hoặc tắt ghé trường để đi thẳng.
4. Chọn hoạt động từ kho hoặc nhập sự kiện. Đối chiếu địa điểm và giờ bắt đầu với thông báo gốc. Thiếu giờ không tự biến thành 00:00. Chỉ số phòng không được coi là địa chỉ đủ rõ; nếu bài ghi rõ cơ sở, ứng dụng giải thích điểm đến là cơ sở chứ chưa xác minh phòng/cổng.
5. Chọn phương tiện: xe máy, ô tô, công cộng, đi bộ, xe đạp. Chặng sau có thể dùng phương tiện khác.
6. Đồng ý chia sẻ địa điểm với Google Maps, sau đó **bấm** mở chỉ đường. Xem thời lượng trên Maps rồi nhập số phút từng chặng, thời gian ở trường và đệm đến sớm. Việc chọn phương tiện không tự tạo ra thời lượng.
7. Bấm **Lập hành trình**. Đổi thông tin sẽ đánh dấu kết quả cũ và khóa sao chép/tải lịch cho đến khi lập lại. Thông tin trong phiên được giữ khi đổi tab; quyền mở Maps không giữ qua lần rời trang.
8. Tải `.ics` rồi nhập vào ứng dụng lịch và bật thông báo. Tệp có nhắc trước mỗi chặng 10 phút, nhưng việc tải xuống **không tự đặt báo thức**. Nội dung sao chép và tệp lịch không tự thêm địa chỉ xuất phát.

## Phạm vi và giới hạn

- Đây là kế hoạch thời gian cục bộ + liên kết chỉ đường Google Maps. **Không có geocoding, định tuyến hay traffic/ETA API trong ứng dụng.** Sơ đồ SVG chỉ biểu diễn thứ tự điểm dừng, không phải đường đi hay khoảng cách thật.
- Công thức: rời nhà = giờ bắt đầu − đệm đến sớm − chặng sau − ở trường − chặng đầu. Nếu đi thẳng, bỏ chặng sau và ở trường. Tất cả giờ kế hoạch dùng UTC+7, độc lập timezone của máy.
- Thời gian do người dùng nhập, chưa tính biến động giao thông, chờ xe, gửi xe, đi bộ vào phòng trừ khi người dùng đã tính vào số phút/đệm.
- Maps URLs không cần API key. Các phương tiện không đồng nhất hoặc công cộng dùng liên kết từng chặng. Một số phiên bản Maps có thể bỏ qua waypoint; luôn có liên kết riêng để kiểm tra. Maps có thể không hỗ trợ mọi phương tiện tại mọi địa phương.
- Cảnh báo trùng giờ chỉ đối chiếu **khoảng đang di chuyển** với lịch đã lưu của tài khoản. Thời gian ở trường không bị coi là xung đột để không chặn buổi học mà người dùng chủ động ghé. Chưa kiểm tra trọn thời gian sự kiện vì người dùng có thể chỉ nhập giờ bắt đầu. Lịch thiếu/chưa tải được được nói rõ, không xem là an toàn tuyệt đối.
- Hỗ trợ lịch theo thứ, ngày cụ thể, hạn lặp, chặng đi qua nửa đêm và cuộc hẹn qua đêm. Không suy ra thời gian đi giữa hai cuộc hẹn khác ngoài hành trình hiện tại.
- Không thay đổi thuật toán chọn hoạt động NET/GROSS, điểm chính thức, điểm dự kiến, tham gia hay lịch học đã đồng bộ. Không ghi thêm lịch vào database; nhắc lịch là tệp xuất rõ ràng.

## Riêng tư

- Không có request chứa địa chỉ xuất phát tới backend; không nhúng bản đồ/tải chỉ đường tự động. Chỉ tạo link hoạt động khi người dùng đã cho phép. Bấm mở sẽ chia sẻ những điểm trên link với Google Maps (dịch vụ bên ngoài).
- Mặc định địa chỉ chỉ ở React state trong phiên. **Nhớ trên thiết bị** là thao tác opt-in, lưu `home/campus/customSchool/mode/viaSchool` ở localStorage, không lưu sự kiện/thời lượng/lịch cá nhân ở đó.
- Khóa lưu tách theo ID tài khoản (`drl_journey_v1:user:<id>`), hoặc guest; địa chỉ không đồng bộ máy chủ và không tự chuyển qua tài khoản khác. Đổi tài khoản/đăng xuất xóa bản nháp ở bộ nhớ ứng dụng; dữ liệu đã chủ động ghi nhớ vẫn ở trình duyệt cho đến khi xóa.
- **Xóa địa chỉ** bỏ bản ghi localStorage của phạm vi hiện tại, điểm xuất phát và phương án trong phiên; vô hiệu hóa phản hồi vị trí thiết bị còn đang chờ. Trình duyệt chặn lưu trữ sẽ có thông báo, không giả vờ lưu/xóa thành công.
- localStorage không được mã hóa và không thay thế bảo vệ tài khoản/thiết bị. Máy dùng chung nên tránh ghi nhớ và xóa dữ liệu sau khi dùng.

## Cấu trúc

- `frontend/src/components/journeyModel.mjs`: hàm thuần về dữ liệu, link, ngày UTC+7, tính giờ, xung đột, ICS và preference guards.
- `frontend/src/pages/Journey.jsx`: form, fetch kho/lịch, quyền Maps/vị trí, snapshot kết quả và bảo toàn bản nháp qua tab.
- `frontend/src/components/JourneyScene.jsx`: SVG tự vẽ, không thư viện bản đồ, không tài nguyên từ xa.
- `frontend/src/journey.css`: hai cột/điện thoại, sáng/tối, focus/skip-link; hiệu ứng vào và vẽ đường ngắn, không vòng lặp. Tôn trọng `pageAnim` và `prefers-reduced-motion`.
- App/ngăn điều hướng/chi tiết hoạt động/Lộ trình/Thời khóa biểu: điểm vào dùng chung, không chuyển địa chỉ qua URL của website.

## Kiểm thử bản cập nhật

```bash
node --test tests/*.test.mjs
TZ=America/New_York node --test tests/journey.test.mjs
npm run build --prefix frontend
python -m pytest <nhóm hồi quy trong .github/workflows/ci.yml> -q
PLAYWRIGHT_MODULE=/path/to/playwright BASE_URL=http://127.0.0.1:20243 node devtests/journey_test.cjs
```

Đã chạy: 91 Node tests đạt (21 bài Hành trình); 281 Python tests trong nhóm CI đạt; build/compile đạt. Browser fixture: Hành trình, điều hướng mobile, RSS recovery, RSS images, activity/regulation reading đều đạt. Hành trình thử ở 320/390/600/768/900/1024/1440px, sáng/tối, motion bật/tắt và OS reduced motion. API/media trong các bài browser được chặn bằng fixture, không ghi dữ liệu thật hoặc gửi địa chỉ thật. Chưa tuyên bố đã thử thiết bị iOS/Safari/Windows thật hay toàn bộ Python suite đều xanh; có 7 lỗi baseline đã biết ngoài nhóm CI.

Tài liệu Maps URL: https://developers.google.com/maps/documentation/urls/get-started
