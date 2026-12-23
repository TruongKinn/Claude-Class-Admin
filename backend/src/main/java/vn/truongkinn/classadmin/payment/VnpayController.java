package vn.truongkinn.classadmin.payment;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** IPN của VNPay. Luôn trả HTTP 200 kèm RspCode; VNPay gửi lại nếu mã không phải 00/02. */
@RestController
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "vnpay")
class VnpayController {
  private static final Logger log = LoggerFactory.getLogger(VnpayController.class);

  record Reply(String RspCode, String Message) {}

  private final PaymentService payments;
  private final PaymentGateway gateway;

  VnpayController(PaymentService payments, PaymentGateway gateway) {
    this.payments = payments;
    this.gateway = gateway;
  }

  // Công khai: xác thực bằng vnp_SecureHash.
  @GetMapping("/api/payments/webhook/vnpay")
  @PreAuthorize("permitAll()")
  Reply ipn(@RequestParam Map<String, String> params) {
    try {
      var notification = gateway.verify(new PaymentGateway.Callback(params, null, null));
      if (notification.isEmpty()) return new Reply("97", "Invalid signature");
      return switch (payments.settle(notification.get())) {
        case DONE -> new Reply("00", "Confirm Success");
        case ALREADY -> new Reply("02", "Order already confirmed");
        case NOT_FOUND -> new Reply("01", "Order not found");
        case BAD_AMOUNT -> new Reply("04", "Invalid amount");
      };
    } catch (RuntimeException e) {
      log.error("Lỗi xử lý IPN VNPay", e);
      return new Reply("99", "Unknown error");
    }
  }
}
