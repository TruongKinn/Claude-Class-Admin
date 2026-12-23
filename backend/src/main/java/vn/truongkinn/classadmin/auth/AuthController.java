package vn.truongkinn.classadmin.auth;

import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.AppProperties;
import vn.truongkinn.classadmin.repo.UserRepository;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Đăng nhập, đổi mật khẩu, đăng xuất đều diễn ra ở Keycloak; app chỉ cho biết "tôi là ai". */
@RestController
public class AuthController {
  record Profile(UUID id, String username, String fullName, String role, UUID tenantId) {}

  record Config(String url, String realm, String clientId) {}

  private final UserRepository users;
  private final CurrentUser me;
  private final AppProperties props;

  AuthController(UserRepository users, CurrentUser me, AppProperties props) {
    this.users = users;
    this.me = me;
    this.props = props;
  }

  @GetMapping("/api/auth/me")
  Profile me() {
    var u = users.findById(me.id()).orElseThrow(ApiException::forbidden);
    return new Profile(u.getId(), u.getUsername(), u.getFullName(), u.getRole().name(), u.getTenantId());
  }

  /** Web và app hỏi địa chỉ Keycloak ở đây, người dùng chỉ phải cấu hình địa chỉ API. */
  @GetMapping("/api/public/config")
  Config config() {
    var kc = props.keycloak();
    return new Config(kc.publicUrl(), kc.realm(), kc.appClientId());
  }
}
