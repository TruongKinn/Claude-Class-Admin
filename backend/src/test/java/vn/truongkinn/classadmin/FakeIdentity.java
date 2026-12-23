package vn.truongkinn.classadmin;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.simple.JdbcClient;
import vn.truongkinn.classadmin.jobs.Job;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.identity.IdentityProvider;

/**
 * Keycloak giả trong bộ nhớ và token ký bằng khóa test, để test nghiệp vụ chạy nhanh. Keycloak thật
 * được kiểm ở KeycloakTest.
 */
@TestConfiguration
public class FakeIdentity {
  private static final SecretKeySpec KEY =
      new SecretKeySpec("khoa-ky-token-chi-dung-trong-test-0123456789".getBytes(), "HmacSHA256");

  public static String token(String subject) {
    var claims = JwtClaimsSet.builder().subject(subject).issuedAt(Instant.now())
        .expiresAt(Instant.now().plusSeconds(600)).build();
    return new NimbusJwtEncoder(new ImmutableSecret<>(KEY))
        .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
        .getTokenValue();
  }

  @Bean
  @Primary
  JwtDecoder testJwtDecoder() {
    return NimbusJwtDecoder.withSecretKey(KEY).macAlgorithm(MacAlgorithm.HS256).build();
  }

  @Bean
  @Primary
  Store fakeIdentityProvider() {
    return new Store();
  }

    @Bean
    Job brokenJob() {
      return new Job() {
        public String name() {
          return "test-broken";
        }

        public String description() {
          return "Luôn lỗi";
        }

        public String defaultCron() {
          return "0 0 0 1 1 *";
        }

        public int maxAttempts() {
          return 2;
        }

        public String run() {
          throw new IllegalStateException("hỏng rồi");
        }
      };
    }

  /** Dữ liệu test dùng chung nhiều context, mỗi context một Keycloak giả: không cho job đồng bộ tự chạy. */
  @Bean
  Object noIdentitySchedule(JdbcClient jdbc) {
    return new Object() {
      @EventListener(ApplicationReadyEvent.class)
      @Order(Ordered.LOWEST_PRECEDENCE)
      public void disable() {
        jdbc.sql("update scheduled_job set enabled = false where name like 'identity-%'").update();
      }
    };
  }

  public static class Store implements IdentityProvider {
    public final Map<String, Identity> users = new ConcurrentHashMap<>();
    public final Map<String, String> passwords = new ConcurrentHashMap<>();
    public final List<Change> changes = new ArrayList<>();

    public Optional<Identity> find(String id) {
      return Optional.ofNullable(users.get(id));
    }

    public Optional<Identity> findByUsername(String username) {
      return users.values().stream().filter(u -> u.username().equals(username)).findFirst();
    }

    public List<Identity> list(int first, int max) {
      return users.values().stream().skip(first).limit(max).toList();
    }

    public synchronized String create(String username, String fullName, String password, boolean enabled, String role) {
      if (findByUsername(username).isPresent()) throw ApiException.conflict("Tên đăng nhập đã được dùng.");
      String id = UUID.randomUUID().toString();
      users.put(id, new Identity(id, username, fullName, enabled));
      if (password != null) passwords.put(id, password);
      return id;
    }

    public void update(String id, String fullName, boolean enabled, String role) {
      users.computeIfPresent(id, (k, u) -> new Identity(k, u.username(), fullName, enabled));
    }

    public void resetPassword(String id, String password) {
      passwords.put(id, password);
    }

    public void logout(String id) {}

    public void delete(String id) {
      users.remove(id);
    }

    public synchronized List<Change> changesSince(long time) {
      return changes.stream().filter(c -> c.time() > time).toList();
    }
  }
}
