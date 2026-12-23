package vn.truongkinn.classadmin.auth;

import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.domain.Tenant;
import vn.truongkinn.classadmin.domain.User;
import vn.truongkinn.classadmin.repo.TenantRepository;
import vn.truongkinn.classadmin.repo.UserRepository;

/** Tạo trung tâm và tài khoản: dùng chung cho đăng ký, chủ lớp và quản trị nền tảng. */
@Service
public class AccountCreator {
  public static final String USERNAME_PATTERN = "^[a-z0-9._]{4,60}$";

  private final UserRepository users;
  private final TenantRepository tenants;
  private final PasswordEncoder passwords;
  private final StringRedisTemplate redis;
  private final JdbcClient jdbc;
  private final Audit audit;

  public AccountCreator(
      UserRepository users,
      TenantRepository tenants,
      PasswordEncoder passwords,
      StringRedisTemplate redis,
      JdbcClient jdbc,
      Audit audit) {
    this.users = users;
    this.tenants = tenants;
    this.passwords = passwords;
    this.redis = redis;
    this.jdbc = jdbc;
    this.audit = audit;
  }

  /** Trung tâm mới kèm chủ lớp. actorId null nghĩa là tự đăng ký. */
  @Transactional
  public Tenant createCenter(String centerName, String ownerName, String username, String password, UUID actorId) {
    Tenant tenant = new Tenant();
    tenant.setName(centerName.trim());
    // Ghi ngay để các câu SQL sau thỏa khóa ngoại.
    tenant = tenants.saveAndFlush(tenant);
    jdbc.sql("insert into legal_profiles(tenant_id) values (?) on conflict do nothing")
        .param(tenant.getId())
        .update();
    User owner = createUser(tenant.getId(), username, password, ownerName, Role.OWNER);
    audit.log(tenant.getId(), actorId == null ? owner.getId() : actorId, "tenant_create", tenant.getName());
    return tenant;
  }

  @Transactional
  public User createUser(UUID tenantId, String username, String password, String fullName, Role role) {
    if (users.existsByUsernameIgnoreCase(username)) throw ApiException.conflict("Tên đăng nhập đã được dùng.");
    User user = new User();
    user.setTenantId(tenantId);
    user.setUsername(username);
    user.setPasswordHash(encode(password));
    user.setFullName(fullName.trim());
    user.setRole(role);
    user = users.saveAndFlush(user);
    clearLoginFailures(username);
    return user;
  }

  /** BCrypt chỉ nhận 72 byte; chữ có dấu chiếm nhiều byte hơn một ký tự. */
  public String encode(String password) {
    if (password.getBytes(StandardCharsets.UTF_8).length > 72) throw ApiException.bad("Mật khẩu quá dài.");
    return passwords.encode(password);
  }

  /** Bỏ khóa đăng nhập còn lại của tên này (tài khoản mới hoặc vừa được đặt lại mật khẩu). */
  public void clearLoginFailures(String username) {
    redis.delete("login-fail:" + username);
  }
}
