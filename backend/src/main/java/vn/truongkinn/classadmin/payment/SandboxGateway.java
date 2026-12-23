package vn.truongkinn.classadmin.payment;

import java.util.Optional;
import java.util.UUID;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import vn.truongkinn.classadmin.domain.PaymentOrder;

/**
 * Cổng giả lập. Webhook: thân JSON {orderId, amount, success, transactionId?}, header X-Signature là
 * hex HMAC-SHA256 của đúng các byte thân, khóa app.payment.webhook-secret.
 */
public class SandboxGateway implements PaymentGateway {
  private record Event(UUID orderId, Long amount, Boolean success, String transactionId) {}

  private final String secret;
  private final String returnUrl;
  private final JsonMapper json;

  public SandboxGateway(String secret, String returnUrl, JsonMapper json) {
    this.secret = secret;
    this.returnUrl = returnUrl;
    this.json = json;
  }

  /** Chưa đặt khóa thì coi như tắt: không nhận webhook, không cho tự xác nhận đơn. */
  boolean enabled() {
    return secret != null && !secret.isBlank();
  }

  @Override
  public String name() {
    return "sandbox";
  }

  @Override
  public String payUrl(PaymentOrder order, String clientIp) {
    return returnUrl + (returnUrl.contains("?") ? "&" : "?") + "orderId=" + order.getId();
  }

  String sign(byte[] body) {
    return Signatures.hmac("HmacSHA256", secret, body);
  }

  @Override
  public Optional<Notification> verify(Callback c) {
    if (!enabled() || c.body() == null || !Signatures.matches(sign(c.body()), c.signature())) {
      return Optional.empty();
    }
    try {
      Event e = json.readValue(c.body(), Event.class);
      if (e == null || e.orderId() == null || e.amount() == null || e.success() == null) {
        return Optional.empty();
      }
      return Optional.of(new Notification(e.orderId(), e.amount(), e.success(), e.transactionId()));
    } catch (JacksonException ex) {
      return Optional.empty();
    }
  }
}
