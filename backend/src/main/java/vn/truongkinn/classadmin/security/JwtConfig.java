package vn.truongkinn.classadmin.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import vn.truongkinn.classadmin.common.AppProperties;

@Configuration
public class JwtConfig {
  public static final String ISSUER = "class-admin";
  /** Khóa Redis: thời điểm (giây) thu hồi mọi access token của một người. */
  public static final String REVOKED = "revoked:";

  private static SecretKey key(AppProperties props) {
    byte[] bytes = props.jwt().secret().getBytes(StandardCharsets.UTF_8);
    // Không có giá trị mặc định: thiếu khóa thì không cho khởi động.
    if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET phải dài ít nhất 32 ký tự");
    return new SecretKeySpec(bytes, "HmacSHA256");
  }

  @Bean
  JwtEncoder jwtEncoder(AppProperties props) {
    return new NimbusJwtEncoder(new ImmutableSecret<>(key(props)));
  }

  @Bean
  JwtDecoder jwtDecoder(AppProperties props, StringRedisTemplate redis) {
    NimbusJwtDecoder decoder =
        NimbusJwtDecoder.withSecretKey(key(props)).macAlgorithm(MacAlgorithm.HS256).build();
    OAuth2TokenValidator<Jwt> notRevoked =
        jwt -> {
          String at = null;
          try {
            at = redis.opsForValue().get(REVOKED + jwt.getSubject());
          } catch (RuntimeException e) {
            // Redis hỏng: chấp nhận, token vẫn hết hạn sau vài phút.
          }
          return at != null && jwt.getIssuedAt().getEpochSecond() < Long.parseLong(at)
              ? OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"))
              : OAuth2TokenValidatorResult.success();
        };
    decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(ISSUER), notRevoked));
    return decoder;
  }
}
