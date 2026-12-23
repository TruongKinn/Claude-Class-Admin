package vn.truongkinn.classadmin.payment;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.common.ApiException;

/** Chỉ tồn tại khi provider = sandbox; cổng khác thì các đường dẫn này trả 404. */
@RestController
@RequestMapping("/api/payments")
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "sandbox")
class SandboxController {
  record Complete(@NotNull Boolean success) {}

  private final PaymentService payments;
  private final SandboxGateway gateway;

  SandboxController(PaymentService payments, PaymentGateway gateway) {
    this.payments = payments;
    this.gateway = (SandboxGateway) gateway;
  }

  private void requireEnabled() {
    if (!gateway.enabled()) throw ApiException.notFound();
  }

  @PostMapping("/{id}/sandbox-complete")
  @PreAuthorize("hasAnyRole('OWNER','PARENT')")
  PaymentService.Order complete(
      @PathVariable UUID id, @Valid @RequestBody Complete body, HttpServletRequest req) {
    requireEnabled();
    return payments.complete(id, body.success(), req.getRemoteAddr());
  }

  // Công khai: xác thực bằng chữ ký HMAC, không bằng JWT.
  @PostMapping("/webhook/sandbox")
  @PreAuthorize("permitAll()")
  Map<String, String> webhook(
      @RequestHeader(name = "X-Signature", required = false) String signature,
      @RequestBody byte[] body) {
    requireEnabled();
    if (body.length > 4096) throw ApiException.bad("Nội dung quá lớn.");
    var notification =
        gateway
            .verify(new PaymentGateway.Callback(Map.of(), body, signature))
            .orElseThrow(
                () -> new ApiException(HttpStatus.UNAUTHORIZED, "bad_signature", "Chữ ký không hợp lệ."));
    return switch (payments.settle(notification)) {
      case DONE -> Map.of("status", "ok");
      case ALREADY -> Map.of("status", "already_processed");
      case NOT_FOUND -> throw ApiException.notFound();
      case BAD_AMOUNT -> throw ApiException.bad("Số tiền không khớp đơn.");
    };
  }
}
