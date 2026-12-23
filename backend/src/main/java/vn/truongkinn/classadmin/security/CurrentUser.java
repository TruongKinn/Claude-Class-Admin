package vn.truongkinn.classadmin.security;

import java.util.UUID;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.domain.Role;

/** Người đang gọi, lấy từ JWT đã kiểm chữ ký. Không bao giờ nhận tenantId từ request. */
@Component
public class CurrentUser {
  public UUID id() {
    return UUID.fromString(jwt().getClaimAsString("uid"));
  }

  public Role role() {
    return Role.valueOf(jwt().getClaimAsString("role"));
  }

  public UUID tenantId() {
    String tenant = jwt().getClaimAsString("tenant");
    if (tenant == null) throw ApiException.forbidden();
    return UUID.fromString(tenant);
  }

  private Jwt jwt() {
    var auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt)) throw ApiException.forbidden();
    return jwt;
  }
}
