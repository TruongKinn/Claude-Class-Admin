package vn.truongkinn.classadmin.common;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app")
public record AppProperties(
    Keycloak keycloak, List<String> corsOrigins, RateLimit rateLimit, Payment payment, boolean seedDemo) {
  /** publicUrl: địa chỉ trình duyệt dùng (nằm trong issuer). internalUrl: địa chỉ API gọi. */
  public record Keycloak(
      String publicUrl, String internalUrl, String realm, String appClientId, String clientId, String clientSecret) {
    public String issuer() {
      return publicUrl + "/realms/" + realm;
    }
  }

  public record RateLimit(boolean enabled, int perMinute, int authPerMinute) {}

  public record Payment(
      String provider, boolean allowSandbox, String webhookSecret, String returnUrl, Vnpay vnpay) {}

  public record Vnpay(String tmnCode, String secret, String url) {}
}
