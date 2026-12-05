"""Static provider diagnostics: never echo response bodies, URLs or credentials."""
import logging
from fastapi import HTTPException

logger = logging.getLogger(__name__)

# Keep public text useful without asserting that billing, a key or a model is
# definitely the cause. Provider HTTP status alone cannot prove those details.
_ERRORS = {
    400: ('AI_REQUEST_REJECTED', 'Nhà cung cấp AI từ chối yêu cầu (400). Quản trị viên cần kiểm tra API key, mô hình và cấu hình yêu cầu trên máy chủ.'),
    401: ('AI_AUTH_FAILED', 'Kết nối AI của máy chủ chưa được xác thực (401). Quản trị viên cần kiểm tra hoặc thay API key; bạn không cần nhập khóa tại đây.'),
    402: ('AI_PAYMENT_REQUIRED', 'Nhà cung cấp yêu cầu thanh toán cho cấu hình AI hiện tại (402). Quản trị viên cần kiểm tra tài khoản hoặc chọn cấu hình khác; ứng dụng không tự bật thanh toán.'),
    403: ('AI_ACCESS_DENIED', 'Nhà cung cấp từ chối quyền truy cập AI (403). Quản trị viên cần kiểm tra quyền của khóa, dự án và điều kiện truy cập; chưa thể kết luận phải bật thanh toán.'),
    404: ('AI_MODEL_NOT_FOUND', 'Không tìm thấy mô hình hoặc đường dẫn AI đang cấu hình (404). Quản trị viên cần kiểm tra DRL_AI_MODEL có khả dụng và hỗ trợ tạo nội dung với khóa/dự án này. Bật billing hoặc nâng cấp Render không phải cách sửa mặc định cho lỗi này.'),
    429: ('AI_QUOTA_LIMIT', 'Nhà cung cấp AI đang giới hạn tốc độ hoặc hạn mức (429). Hãy chờ trước khi thử lại; nếu vẫn lỗi, quản trị viên cần kiểm tra quota của dự án và mô hình. Ứng dụng không tự bật thanh toán.'),
}


def provider_http_error(status, provider):
    code, message = _ERRORS.get(status, (
        ('AI_PROVIDER_UNAVAILABLE', 'Nhà cung cấp AI đang gặp lỗi tạm thời (5xx). Bạn thử lại sau nhé.')
        if isinstance(status, int) and 500 <= status <= 599 else
        ('AI_PROVIDER_REJECTED', 'Nhà cung cấp AI chưa xử lý được yêu cầu. Quản trị viên cần kiểm tra cấu hình và trạng thái dịch vụ.')
    ))
    # Only fixed labels and a validated integer; never log exceptions, response
    # text, headers, model names, prompts or request URLs (which may hold keys).
    safe_provider = provider if provider in ('GEMINI', 'OPENROUTER') else 'UNKNOWN'
    safe_status = status if isinstance(status, int) and 100 <= status <= 599 else None
    logger.warning('AI provider failure provider=%s http_status=%s code=%s', safe_provider, safe_status, code)
    return HTTPException(502, message, headers={'X-AI-Error-Code': code})
