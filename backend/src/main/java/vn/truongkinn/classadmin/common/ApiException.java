package vn.truongkinn.classadmin.common;

import org.springframework.http.HttpStatus;

/** Lỗi nghiệp vụ. Thông báo tiếng Việt, hiện được cho người dùng. */
public class ApiException extends RuntimeException {
  private final HttpStatus status;
  private final String code;

  public ApiException(HttpStatus status, String code, String message) {
    super(message);
    this.status = status;
    this.code = code;
  }

  public HttpStatus status() {
    return status;
  }

  public String code() {
    return code;
  }

  public static ApiException notFound() {
    return new ApiException(HttpStatus.NOT_FOUND, "not_found", "Không tìm thấy.");
  }

  public static ApiException forbidden() {
    return new ApiException(HttpStatus.FORBIDDEN, "forbidden", "Bạn không có quyền làm việc này.");
  }

  public static ApiException bad(String message) {
    return new ApiException(HttpStatus.BAD_REQUEST, "bad_request", message);
  }

  public static ApiException conflict(String message) {
    return new ApiException(HttpStatus.CONFLICT, "conflict", message);
  }

  public static ApiException proRequired() {
    return new ApiException(
        HttpStatus.PAYMENT_REQUIRED, "pro_required", "Chức năng này cần gói Pro.");
  }
}
