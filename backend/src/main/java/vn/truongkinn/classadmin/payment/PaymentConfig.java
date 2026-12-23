package vn.truongkinn.classadmin.payment;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.json.JsonMapper;
import vn.truongkinn.classadmin.common.AppProperties;

/** Chọn đúng một cổng theo app.payment.provider; cấu hình sai thì không khởi động. */
@Configuration
class PaymentConfig {
  @Bean
  PaymentGateway paymentGateway(AppProperties props, JsonMapper json) {
    var p = props.payment();
    return switch (p.provider()) {
      // Cổng giả lập cho phép tự xác nhận "đã trả", nên ngoài môi trường dev phải tắt hẳn.
      case "sandbox" ->
          new SandboxGateway(p.allowSandbox() ? p.webhookSecret() : "", p.returnUrl(), json);
      case "vnpay" -> {
        var v = p.vnpay();
        if (v.tmnCode().isBlank() || v.secret().isBlank()) {
          throw new IllegalStateException("Thiếu VNPAY_TMN_CODE hoặc VNPAY_SECRET.");
        }
        yield new VnpayGateway(v.tmnCode(), v.secret(), v.url(), p.returnUrl());
      }
      default -> throw new IllegalStateException("app.payment.provider không hợp lệ: " + p.provider());
    };
  }
}
