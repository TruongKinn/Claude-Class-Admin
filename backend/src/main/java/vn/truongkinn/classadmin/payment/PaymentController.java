package vn.truongkinn.classadmin.payment;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.common.ApiException;

@RestController
@RequestMapping("/api/payments")
class PaymentController {
  record Tuition(
      @NotNull UUID studentId, @Pattern(regexp = "\\d{4}-(0[1-9]|1[0-2])") String month) {}

  private final PaymentService payments;

  PaymentController(PaymentService payments) {
    this.payments = payments;
  }

  private static String key(String raw) {
    if (raw == null || !raw.matches("[A-Za-z0-9._:-]{8,80}")) {
      throw ApiException.bad("Thiếu hoặc sai header Idempotency-Key (8-80 ký tự).");
    }
    return raw;
  }

  @PostMapping("/tuition")
  @PreAuthorize("hasRole('PARENT')")
  @ResponseStatus(HttpStatus.CREATED)
  PaymentService.Order tuition(
      @RequestHeader(name = "Idempotency-Key", required = false) String key,
      @Valid @RequestBody Tuition body,
      HttpServletRequest req) {
    return payments.tuition(key(key), body.studentId(), body.month(), req.getRemoteAddr());
  }

  @PostMapping("/plan")
  @PreAuthorize("hasRole('OWNER')")
  @ResponseStatus(HttpStatus.CREATED)
  PaymentService.Order plan(
      @RequestHeader(name = "Idempotency-Key", required = false) String key, HttpServletRequest req) {
    return payments.plan(key(key), req.getRemoteAddr());
  }

  @GetMapping("/{id}")
  @PreAuthorize("hasAnyRole('OWNER','PARENT')")
  PaymentService.Order get(@PathVariable UUID id, HttpServletRequest req) {
    return payments.get(id, req.getRemoteAddr());
  }

  @GetMapping
  @PreAuthorize("hasRole('OWNER')")
  List<PaymentService.Order> list(HttpServletRequest req) {
    return payments.list(req.getRemoteAddr());
  }
}
