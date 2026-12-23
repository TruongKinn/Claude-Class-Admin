package vn.truongkinn.classadmin.security;

import java.util.List;
import org.springframework.core.convert.converter.Converter;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Token chỉ chứng minh "là ai". Vai, trung tâm và trạng thái khóa lấy từ database ở mỗi request, nên
 * khóa tài khoản có hiệu lực ngay và vai trong token không được tin.
 */
@Component
public class AccountAuthentication implements Converter<Jwt, AbstractAuthenticationToken> {
  private final JdbcClient jdbc;

  public AccountAuthentication(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  @Override
  public AbstractAuthenticationToken convert(Jwt token) {
    var account =
        jdbc.sql(
                "select u.id, u.role, u.tenant_id from users u left join tenants t on t.id = u.tenant_id"
                    + " where u.keycloak_id = ? and u.active and coalesce(t.active, true)")
            .param(token.getSubject())
            .query((rs, n) -> new String[] {rs.getString(1), rs.getString(2), rs.getString(3)})
            .optional()
            .orElseThrow(() -> new DisabledException("Tài khoản không dùng được."));
    Jwt enriched =
        Jwt.withTokenValue(token.getTokenValue())
            .headers(h -> h.putAll(token.getHeaders()))
            .claims(c -> {
              c.putAll(token.getClaims());
              c.put("uid", account[0]);
              c.put("role", account[1]);
              if (account[2] == null) c.remove("tenant");
              else c.put("tenant", account[2]);
            })
            .build();
    return new JwtAuthenticationToken(enriched, List.of(new SimpleGrantedAuthority("ROLE_" + account[1])));
  }
}
