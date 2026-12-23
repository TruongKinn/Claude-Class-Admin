package vn.truongkinn.classadmin.common;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app")
public record AppProperties(
    Jwt jwt, List<String> corsOrigins, RateLimit rateLimit, Payment payment, boolean seedDemo) {
  public record Jwt(String secret, Duration accessTtl, Duration refreshTtl) {}

  public record RateLimit(boolean enabled, int perMinute, int authPerMinute) {}

  public record Payment(
      String provider, boolean allowSandbox, String webhookSecret, String returnUrl, Vnpay vnpay) {}

  public record Vnpay(String tmnCode, String secret, String url) {}
}
