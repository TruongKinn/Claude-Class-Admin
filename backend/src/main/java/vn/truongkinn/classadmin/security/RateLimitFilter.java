package vn.truongkinn.classadmin.security;

import io.github.bucket4j.BucketConfiguration;
import io.github.bucket4j.distributed.ExpirationAfterWriteStrategy;
import io.github.bucket4j.distributed.proxy.ProxyManager;
import io.github.bucket4j.redis.lettuce.Bucket4jLettuce;
import io.lettuce.core.RedisClient;
import io.lettuce.core.RedisURI;
import io.lettuce.core.codec.ByteArrayCodec;
import io.lettuce.core.codec.RedisCodec;
import io.lettuce.core.codec.StringCodec;
import jakarta.annotation.PreDestroy;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import vn.truongkinn.classadmin.common.AppProperties;

/** Token bucket lưu ở Redis nên giới hạn đúng cả khi chạy nhiều bản ứng dụng. */
@Component
public class RateLimitFilter extends OncePerRequestFilter {
  private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);
  private final AppProperties.RateLimit limits;
  private final RedisURI uri;
  private volatile RedisClient client;
  private volatile ProxyManager<String> buckets;

  public RateLimitFilter(
      AppProperties props,
      @Value("${spring.data.redis.host}") String host,
      @Value("${spring.data.redis.port}") int port) {
    this.limits = props.rateLimit();
    this.uri = RedisURI.builder().withHost(host).withPort(port).withTimeout(Duration.ofSeconds(1)).build();
  }

  private synchronized ProxyManager<String> buckets() {
    if (buckets == null) {
      client = RedisClient.create(uri);
      var connection = client.connect(RedisCodec.of(StringCodec.UTF8, ByteArrayCodec.INSTANCE));
      buckets =
          Bucket4jLettuce.casBasedBuilder(connection)
              .expirationAfterWrite(
                  ExpirationAfterWriteStrategy.basedOnTimeForRefillingBucketUpToMax(
                      Duration.ofMinutes(2)))
              .build();
    }
    return buckets;
  }

  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    // Đường dẫn đã giải mã, để /api/auth/%6Cogin không lách được giới hạn.
    String path = req.getServletPath() + (req.getPathInfo() == null ? "" : req.getPathInfo());
    if (!limits.enabled() || !path.startsWith("/api/") || "OPTIONS".equals(req.getMethod())) {
      chain.doFilter(req, res);
      return;
    }
    boolean sensitive =
        path.startsWith("/api/auth/login") || path.startsWith("/api/auth/register");
    var auth = SecurityContextHolder.getContext().getAuthentication();
    boolean signedIn = auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName());
    String key =
        "rl:" + (sensitive ? "auth:" + req.getRemoteAddr() : signedIn ? "u:" + auth.getName() : "ip:" + req.getRemoteAddr());
    int capacity = sensitive ? limits.authPerMinute() : limits.perMinute();
    try {
      var config =
          BucketConfiguration.builder()
              .addLimit(l -> l.capacity(capacity).refillGreedy(capacity, Duration.ofMinutes(1)))
              .build();
      var probe = buckets().builder().build(key, () -> config).tryConsumeAndReturnRemaining(1);
      if (!probe.isConsumed()) {
        res.setStatus(429);
        res.setHeader("Retry-After", String.valueOf(probe.getNanosToWaitForRefill() / 1_000_000_000 + 1));
        res.setContentType("application/problem+json;charset=UTF-8");
        res.getWriter().write("{\"status\":429,\"code\":\"rate_limited\",\"detail\":\"Bạn thao tác quá nhanh, hãy thử lại sau.\"}");
        return;
      }
    } catch (RuntimeException e) {
      // Redis hỏng thì không chặn người dùng; đăng nhập sai vẫn bị khóa ở AuthService.
      log.warn("Không kiểm được giới hạn tần suất: {}", e.toString());
    }
    chain.doFilter(req, res);
  }

  @PreDestroy
  void close() {
    if (client != null) client.shutdown();
  }

  /** Bộ lọc chỉ chạy trong chuỗi bảo mật, không đăng ký thêm ở servlet. */
  @Configuration
  static class NoServletRegistration {
    @Bean
    FilterRegistrationBean<RateLimitFilter> rateLimitRegistration(RateLimitFilter filter) {
      var bean = new FilterRegistrationBean<>(filter);
      bean.setEnabled(false);
      return bean;
    }
  }
}
