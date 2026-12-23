package vn.truongkinn.classadmin.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import vn.truongkinn.classadmin.common.AppProperties;

/** Kiểm token do Keycloak ký: chữ ký (JWKS), issuer, hạn và audience của đúng API này. */
@Configuration
public class JwtConfig {
  public static final String AUDIENCE = "class-admin-api";

  @Bean
  JwtDecoder jwtDecoder(AppProperties props) {
    var kc = props.keycloak();
    if (kc.clientSecret().isBlank()) throw new IllegalStateException("Thiếu KC_SYNC_SECRET");
    NimbusJwtDecoder decoder =
        NimbusJwtDecoder.withJwkSetUri(
                kc.internalUrl() + "/realms/" + kc.realm() + "/protocol/openid-connect/certs")
            .build();
    decoder.setJwtValidator(
        new DelegatingOAuth2TokenValidator<>(
            JwtValidators.createDefaultWithIssuer(kc.issuer()),
            new JwtClaimValidator<java.util.List<String>>("aud", aud -> aud != null && aud.contains(AUDIENCE))));
    return decoder;
  }
}
