/** View-only guidance: public browsing is optional-login; signed-in imports are private per account. */
export function accountTutorialSteps({ signedIn = false, googleStatus = 'loading' } = {}) {
  const start = { target: '.account-chip', title: 'Mở trang Tài khoản', body: 'Chọn Tài khoản ở góc trên bên phải để xem cách đăng nhập, hồ sơ và kết nối HCMUS. Đăng nhập không phải điều kiện để xem các mục công khai.' };
  if (signedIn) return [start,
    { target: '.account-identity', title: 'Bạn đã đăng nhập rồi', body: 'Kiểm tra danh tính và các tùy chọn bảo mật tại đây. Bạn không cần đăng xuất hay đăng nhập lại để tiếp tục hướng dẫn.' },
    { target: '#profile-title', title: 'Tiếp theo · Hồ sơ sinh viên', body: 'Kiểm tra hồ sơ và mục tiêu điểm ĐRL. Lưu ý: khi đăng nhập, hồ sơ và dữ liệu học tập được lưu riêng theo tài khoản; dữ liệu khách không tự chuyển vào tài khoản.' },
    { target: '.sync-json-guide', title: 'Kết nối dữ liệu HCMUS', body: 'Xem hướng dẫn nhập JSON hoặc dùng extension. ĐRL Buddy không tự đăng nhập cổng trường và không yêu cầu mật khẩu HCMUS. Chọn Hoàn tất để thao tác trực tiếp.' },
  ];
  const google = googleStatus === 'true' ? {
    target: '.google-btn', title: 'Cách 1 · Tiếp tục với Google', body: 'Chọn nút này rồi tự xác nhận trong cửa sổ Google. Nếu dùng cách này, bạn không cần tạo mật khẩu cục bộ. Hướng dẫn không tự đăng nhập thay bạn.',
  } : googleStatus === 'false' ? {
    target: '[data-tutorial="local-form"]', title: 'Dùng cách đăng nhập khả dụng', body: 'Google chưa được cấu hình trên phiên bản này. Bạn có thể dùng tài khoản cục bộ của ĐRL Buddy; không cần tự điền Google Client ID để đăng nhập cục bộ.',
  } : {
    target: '[data-tutorial="auth-card"]', title: 'Kiểm tra cách đăng nhập', body: 'Đang kiểm tra kết nối Google. Nếu chưa có kết quả, bạn vẫn có thể xem cách dùng tài khoản cục bộ ở bước tiếp theo.',
  };
  return [start, google,
    { target: googleStatus === 'true' ? '.account-local-login' : '[data-tutorial="local-form"]', title: 'Cách 2 · Dùng tài khoản cục bộ', body: 'Nhập tên đăng nhập và mật khẩu ĐRL Buddy đã tạo. Chỉ cần chọn một trong hai cách đăng nhập; không nhập mật khẩu cổng HCMUS ở đây.' },
    { target: '[data-tutorial="register-tab"]', title: 'Chưa có tài khoản cục bộ?', body: 'Chọn Đăng ký và điền thông tin của riêng bạn. Đây là lựa chọn thay cho Google, không phải bước bắt buộc sau Google. Chọn Hoàn tất để bắt đầu thao tác.' },
  ];
}
