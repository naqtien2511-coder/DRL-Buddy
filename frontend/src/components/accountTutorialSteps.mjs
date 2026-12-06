/** View-only guidance: public browsing is optional-login; signed-in imports are private per account. */
export function accountTutorialSteps({ signedIn = false, googleStatus = 'loading' } = {}) {
  const start = { target: '.account-chip', title: 'Mở trang Tài khoản', body: 'Chọn Tài khoản ở góc trên bên phải để xem cách đăng nhập, hồ sơ và kết nối HCMUS. Đăng nhập không phải điều kiện để xem các mục công khai.' };
  if (signedIn) return [start,
    { page:'account', target: '.account-identity', title: 'Bạn đã đăng nhập rồi', body: 'Kiểm tra danh tính và các tùy chọn bảo mật tại đây. Bạn không cần đăng xuất hay đăng nhập lại để tiếp tục hướng dẫn.' },
    { page:'account', target: '.profile-card', title: 'Tiếp theo · Hồ sơ sinh viên', body: 'Kiểm tra hồ sơ và mục tiêu điểm ĐRL. Lưu ý: khi đăng nhập, hồ sơ và dữ liệu học tập được lưu riêng theo tài khoản; dữ liệu khách không tự chuyển vào tài khoản.' },
    { page:'account', target: '.sync-dropzone', title: 'Nhập file JSON HCMUS', body: 'Bấm Chọn file JSON hoặc thả file vào khung này để tự đồng bộ. Nút Cách lấy file? có hướng dẫn và video. Nếu đã copy nội dung, mở Dán JSON thủ công. Dữ liệu lưu theo tài khoản; không nhập mật khẩu HCMUS.' },
    { page:'crawler', target: '.crawler-sources', title: 'Thu thập từ nguồn trường và RSS', body: 'Kiểm tra nguồn rồi bấm Bắt đầu thu thập. Nguồn RSS Đoàn Khoa Toán - Tin học đã có sẵn. Bài được lọc và phân tích trước khi vào kho; không phải mọi bài RSS đều là hoạt động ĐRL.' },
    { page:'warehouse', target: '.warehouse-filters', title: 'Tìm và lưu hoạt động tham gia', body: 'Tìm theo tên, lọc nhãn hoặc tiêu chí. Mở hoạt động để xem nguồn và cách đăng ký; đánh dấu Đã tham gia để theo dõi tiến độ. Điểm gợi ý không thay thế điểm chính thức.' },
    { page:'pathway', target: '.studio-fields', title: 'Lên kế hoạch vừa sức', body: 'Chọn ngân sách thời gian, công sức và cơ sở, rồi bấm Tối ưu hóa. Mở Đơn vị công sức là gì? để xem cách tính. Đồng bộ lịch học trước để Buddy có dữ liệu kiểm tra trùng giờ. Hoàn tất hướng dẫn để thao tác trực tiếp.' },
  ];
  const google = googleStatus === 'true' ? {
    target: '.google-btn', title: 'Cách 1 · Tiếp tục với Google', body: 'Chọn nút này rồi tự xác nhận trong cửa sổ Google. Nếu dùng cách này, bạn không cần tạo mật khẩu cục bộ. Hướng dẫn không tự đăng nhập thay bạn.',
  } : googleStatus === 'false' ? {
    target: '[data-tutorial="local-form"]', title: 'Dùng cách đăng nhập khả dụng', body: 'Google chưa được cấu hình trên phiên bản này. Bạn có thể dùng tài khoản cục bộ của ĐRL Buddy; không cần tự điền Google Client ID để đăng nhập cục bộ.',
  } : {
    target: '[data-tutorial="auth-card"]', title: 'Kiểm tra cách đăng nhập', body: 'Đang kiểm tra kết nối Google. Nếu chưa có kết quả, bạn vẫn có thể xem cách dùng tài khoản cục bộ ở bước tiếp theo.',
  };
  return [start, {...google,page:'account'},
    { page:'account', target: googleStatus === 'true' ? '.account-local-login' : '[data-tutorial="local-form"]', title: 'Cách 2 · Dùng tài khoản cục bộ', body: 'Nhập tên đăng nhập và mật khẩu ĐRL Buddy đã tạo. Chỉ cần chọn một trong hai cách đăng nhập; không nhập mật khẩu cổng HCMUS ở đây.' },
    { page:'account', target: '[data-tutorial="register-tab"]', title: 'Chưa có tài khoản cục bộ?', body: 'Chọn Đăng ký và điền thông tin của riêng bạn. Đây là lựa chọn thay cho Google, không phải bước bắt buộc sau Google. Chọn Hoàn tất để bắt đầu thao tác.' },
  ];
}
