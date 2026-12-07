# Quy chế HCMUS và khai báo cán bộ lớp

## Nguồn, phạm vi

- [PDF chính thức: QĐ 1028 ngày 04/09/2020 và sửa đổi QĐ 2739 ngày 12/12/2023](https://hcmus.edu.vn/wp-content/uploads/2026/06/QD-1028-2739-QC-DRL-2020_2023.pdf).
- `drl/regulation.py` lưu bản tóm lược từng mục 1.1–6.7, điều kiện, sửa đổi 2023, xếp loại và ghi chú. Đây **không phải** văn bản thay thế PDF. Mục 5.2 giữ cảnh báo đối chiếu tên giải trong bản gốc, không đoán từ văn bản trích xuất.
- Trang Quy chế có phần tra cứu độc lập với danh mục đã nhập; tìm được mã mục, điều kiện, mức điểm, điểm trừ; có liên kết PDF.
- `GET /api/v1/criteria` trả thêm `regulation`, giữ nguyên `items` để tương thích API cũ.

## Nhóm và điểm dự kiến

`TC_1`…`TC_5` là **mã nhóm của ứng dụng**, không phải số thứ tự 13 tiêu chí trong PDF:

| Mã nhóm | Nội dung | Trần |
|---|---|---:|
| TC_1 | Học tập, nghiên cứu khoa học | 30 |
| TC_2 | Chấp hành nội quy, quy chế | 20 |
| TC_3 | Chính trị, xã hội, văn hóa, thể thao | 25 |
| TC_4 | Xây dựng, phát triển cộng đồng | 25 |
| TC_5 | Nội dung khuyến khích cộng thêm | 30 |

Tổng các trần nhóm là 130, nhưng **kết quả dự đoán cuối cùng tối đa 100**. API có `group_caps_total`, `uncapped_min/max` để giải thích phép chặn tổng. Không tự cộng điểm chấp hành, GPA, hoàn cảnh, giải thưởng hoặc trừ kỷ luật khi chưa có thông tin. Xếp loại có điều kiện kỷ luật, không suy ra đầy đủ chỉ từ điểm.

Các hoạt động vẫn dùng khoảng điểm ước tính hiện có và cần kiểm tra điều kiện/minh chứng; không xem mọi workshop hay chiến dịch là tự động đủ điểm theo quy chế. Bản cập nhật không phải máy tự chấm toàn bộ quy chế. Điểm dự đoán và điểm đã đồng bộ là hai nguồn riêng, không cộng chồng lên nhau. Lộ trình không tự coi khai báo là điểm chính thức.

## Khai báo cán sự lớp — mục 4.7, nhóm 4

Trong **Tài khoản → Hồ sơ sinh viên → Công tác cán bộ lớp** (mặc định thu gọn):

1. Chọn Thành viên Ban cán sự lớp.
2. Chọn Hoàn thành tốt hoặc Hoàn thành xuất sắc nhiệm vụ **tại học kỳ đánh giá đang nhập**. Chỉ giữ chức vụ, chưa đánh giá hoặc không phải học kỳ đánh giá: không cộng.
3. Xác nhận mục 4.7 **chưa có trong dữ liệu hiện tại**.
4. Lưu hồ sơ: thêm **10 điểm dự kiến**, trước trần nhóm 4 là 25; tổng cuối không quá 100. Có thể có tiến độ dù chưa đánh dấu hoạt động nào; khoản khai báo không được tính thành một hoạt động.

Đây là **tự khai, chưa được trường xác nhận**. Đã tính hoặc chưa rõ: cộng 0. Cán bộ Đoàn/Hội hay vai trò khác không mặc định được +10 theo mục 4.7. Mục 4.8 có điều kiện riêng, chỉ được tra cứu, không suy từ chức vụ.

`StudentProfile` có ba cột bổ sung: `officer_role`, `officer_assessment`, `officer_score_status`. Dữ liệu thuộc đúng chủ tài khoản + MSSV + học kỳ, không lan sang tài khoản/học kỳ khác. Đổi MSSV/học kỳ/điểm trên form yêu cầu xác nhận lại. Khi nhập điểm mới từ JSON, giữ vai trò/kết quả đánh giá cũ nhưng đưa trạng thái điểm về `unknown`, để không tự cộng khoản có thể đã được trường tính. Điểm và bảng chi tiết đã đồng bộ không bị tăng thêm do khai báo.

## Dữ liệu cũ và an toàn

- Migration SQLite chỉ thêm cột sau migration schema/chủ sở hữu cũ; không xóa hồ sơ, lịch hay dấu tham gia.
- Chỉ tự chuyển **đúng bộ khung cũ được đóng gói trong app** (tên và trần 20/20/30/15/15 khớp hoàn toàn). Bộ khung tùy chỉnh/đã nhập không bị ghi đè.
- Chuyển khung cũ trong một transaction: đổi tên/trần, đổi mã học tập/nội quy và phân loại lại hoạt động dự kiến theo nội dung khi có tín hiệu. Không thay mã, điểm hoặc trần đã lưu của `StudentCriterionProgress`; không thay tổng điểm hồ sơ. Hoạt động không đủ tín hiệu giữ mã đã chuyển và vẫn cần người dùng kiểm tra.
- Bảng dự đoán luôn sử dụng trần PDF riêng, không lấy nhầm trần của danh mục tùy chỉnh.
- NLP mới: học thuật/kỹ năng → nhóm 1; khảo sát/nội quy → nhóm 2; thể thao/văn hóa → nhóm 3; tình nguyện/hiến máu → nhóm 4; khen thưởng/khuyến khích → nhóm 5. Đây vẫn là gợi ý, không phải xác nhận điều kiện của trường.

## Kiểm thử

```sh
python -m pytest -q tests/test_official_regulation.py tests/test_profile_target.py tests/test_account_academic_scope.py tests/test_dashboard_participation_counts.py tests/test_roadmap_explanations.py tests/test_extension.py tests/test_sqlite_storage.py
python -m pytest -q tests/test_core.py -k 'criterion or progress or framework'
node --test tests/forecast_allocation.test.mjs
npm run build --prefix frontend
PLAYWRIGHT_MODULE=/path/to/playwright node devtests/official_regulation_test.cjs
```

Fixture SQLite/tài khoản và API UI đều tổng hợp; không dùng tài khoản thật để kiểm thử.

Kết quả kiểm tra bản cập nhật:
- 86 kiểm thử Python tập trung về quy chế, đồng bộ, cô lập tài khoản, SQLite, API và lộ trình: đạt.
- 14 hồi quy khung/tiến độ/phân nhóm trong `test_core.py`: đạt; 3 kiểm thử phân bổ Node: đạt.
- Build production và UI Playwright: đạt; khai báo → lưu → khôi phục → dự đoán; chọn “Đã tính” → không cộng lại; tra cứu 4.7/6.7; sáng/tối, 320–1440px. Hai bộ UI hồi quy compact account và disclosure/sync/tour cũng đạt.
- Toàn bộ Python: **286 đạt, 7 lỗi đã có trước** ở xử lý ngày/thời lượng, crawler gate và fixture lộ trình phụ thuộc ngày; chưa sửa các lỗi ngoài phạm vi này. Không tuyên bố toàn bộ suite đều xanh.
- Chưa xác minh triển khai Render hay chạy native Windows.
