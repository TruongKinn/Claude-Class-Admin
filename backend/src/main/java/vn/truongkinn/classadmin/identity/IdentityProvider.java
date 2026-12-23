package vn.truongkinn.classadmin.identity;

import java.util.List;
import java.util.Optional;

/** Hệ thống giữ tài khoản đăng nhập. Bản thật là Keycloak; test dùng bản giả trong bộ nhớ. */
public interface IdentityProvider {
  record Identity(String id, String username, String fullName, boolean enabled) {}

  /** Một thay đổi do người khác (không phải app) thực hiện bên hệ thống đăng nhập. */
  record Change(long time, String identityId) {}

  Optional<Identity> find(String id);

  Optional<Identity> findByUsername(String username);

  List<Identity> list(int first, int max);

  /** password null: người dùng phải được đặt mật khẩu sau. Trùng tên thì ném 409. */
  String create(String username, String fullName, String password, boolean enabled, String role);

  void update(String id, String fullName, boolean enabled, String role);

  void resetPassword(String id, String password);

  void logout(String id);

  void delete(String id);

  List<Change> changesSince(long time);
}
