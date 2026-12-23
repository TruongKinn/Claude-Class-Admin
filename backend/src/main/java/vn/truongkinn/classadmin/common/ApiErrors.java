package vn.truongkinn.classadmin.common;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Mọi lỗi trả về dạng RFC 9457 (ProblemDetail) kèm trường "code". */
@RestControllerAdvice
public class ApiErrors extends ResponseEntityExceptionHandler {
  public static ProblemDetail problem(HttpStatus status, String code, String message) {
    ProblemDetail p = ProblemDetail.forStatusAndDetail(status, message);
    p.setProperty("code", code);
    return p;
  }

  @ExceptionHandler(ApiException.class)
  ProblemDetail api(ApiException e) {
    return problem(e.status(), e.code(), e.getMessage());
  }

  @ExceptionHandler(AccessDeniedException.class)
  ProblemDetail denied() {
    return api(ApiException.forbidden());
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ProblemDetail integrity() {
    return problem(HttpStatus.CONFLICT, "conflict", "Dữ liệu bị trùng hoặc đang được dùng.");
  }

  @ExceptionHandler(OptimisticLockingFailureException.class)
  ProblemDetail stale() {
    return problem(HttpStatus.CONFLICT, "conflict", "Dữ liệu vừa đổi, hãy tải lại.");
  }

  @Override
  protected org.springframework.http.ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException e,
      org.springframework.http.HttpHeaders headers,
      org.springframework.http.HttpStatusCode status,
      org.springframework.web.context.request.WebRequest request) {
    ProblemDetail p =
        problem(HttpStatus.BAD_REQUEST, "invalid", "Vui lòng kiểm tra lại thông tin.");
    p.setProperty(
        "fields",
        e.getBindingResult().getFieldErrors().stream().map(f -> f.getField()).distinct().toList());
    return org.springframework.http.ResponseEntity.badRequest().body(p);
  }
}
