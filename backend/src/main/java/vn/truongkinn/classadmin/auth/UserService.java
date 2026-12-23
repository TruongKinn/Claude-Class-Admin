package vn.truongkinn.classadmin.auth;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.domain.User;
import vn.truongkinn.classadmin.identity.IdentitySync;
import vn.truongkinn.classadmin.repo.StaffRepository;
import vn.truongkinn.classadmin.repo.StudentRepository;
import vn.truongkinn.classadmin.repo.UserRepository;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Tài khoản trong một trung tâm, do chủ lớp quản lý. */
@Service
public class UserService {
  public record Account(UUID id, String username, String fullName, String role, boolean active) {}

  private final UserRepository users;
  private final StaffRepository staff;
  private final StudentRepository students;
  private final AccountCreator accounts;
  private final IdentitySync identity;
  private final CurrentUser me;
  private final JdbcClient jdbc;
  private final Audit audit;

  public UserService(
      UserRepository users,
      StaffRepository staff,
      StudentRepository students,
      AccountCreator accounts,
      IdentitySync identity,
      CurrentUser me,
      JdbcClient jdbc,
      Audit audit) {
    this.users = users;
    this.staff = staff;
    this.students = students;
    this.accounts = accounts;
    this.identity = identity;
    this.me = me;
    this.jdbc = jdbc;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public List<Account> list() {
    return users.findByTenantId(me.tenantId()).stream()
        .sorted(Comparator.comparing(User::getCreatedAt).thenComparing(User::getUsername))
        .map(UserService::view)
        .toList();
  }

  @Transactional
  public Account create(
      String username, String password, String fullName, Role role, UUID staffId, List<UUID> studentIds) {
    UUID tenant = me.tenantId();
    List<UUID> ids = studentIds == null ? List.of() : studentIds.stream().distinct().toList();
    switch (role) {
      case TEACHER -> {
        if (staffId == null || !ids.isEmpty()) throw ApiException.bad("Tài khoản giáo viên cần chọn một nhân sự.");
        staff.findByIdAndTenantId(staffId, tenant).orElseThrow(ApiException::notFound);
      }
      case PARENT -> {
        if (staffId != null || ids.isEmpty()) throw ApiException.bad("Tài khoản phụ huynh cần chọn học sinh.");
      }
      case STUDENT -> {
        if (staffId != null || ids.size() != 1) throw ApiException.bad("Tài khoản học sinh cần chọn đúng một học sinh.");
      }
      default -> throw ApiException.forbidden();
    }
    // Học sinh phải thuộc đúng trung tâm, kiểm trước khi ghi gì.
    for (UUID id : ids) {
      students.findByIdAndTenantId(id, tenant).filter(s -> s.getRemovedAt() == null).orElseThrow(ApiException::notFound);
    }

    User user = accounts.createUser(tenant, username, password, fullName, role);
    if (role == Role.TEACHER) {
      link("update staff set user_id = ? where id = ? and tenant_id = ? and " + free("user_id"),
          user.getId(), staffId, tenant, "Nhân sự này đã có tài khoản.");
    } else {
      String column = role == Role.PARENT ? "parent_user_id" : "user_id";
      for (UUID id : ids) {
        link("update students set " + column + " = ?, version = version + 1"
                + " where id = ? and tenant_id = ? and removed_at is null and " + free(column),
            user.getId(), id, tenant, "Học sinh này đã được gắn tài khoản khác.");
      }
    }
    audit.log(tenant, me.id(), "user_create", role + " " + user.getUsername());
    return view(user);
  }

  /** Chưa gắn ai, hoặc người đang gắn đã bị khóa. Tên cột là hằng trong mã, không nhận từ ngoài. */
  private static String free(String column) {
    return "(" + column + " is null or " + column + " in (select id from users where active = false))";
  }

  /** Cập nhật có điều kiện để hai yêu cầu cùng lúc không gắn đè lên nhau. */
  private void link(String sql, UUID userId, UUID id, UUID tenant, String taken) {
    if (jdbc.sql(sql).params(userId, id, tenant).update() == 0) throw ApiException.conflict(taken);
  }

  @Transactional
  public Account update(UUID id, Boolean active, String password) {
    UUID tenant = me.tenantId();
    User user =
        users.findById(id).filter(u -> tenant.equals(u.getTenantId())).orElseThrow(ApiException::notFound);
    // Chủ lớp đổi mật khẩu của mình qua /auth/password (cần mật khẩu cũ).
    if (user.getRole() == Role.OWNER || user.getRole() == Role.ADMIN) throw ApiException.forbidden();
    if (password != null) {
      identity.resetPassword(user.getId(), password);
      audit.log(tenant, me.id(), "user_password_reset", user.getUsername());
    }
    if (active != null && active != user.isActive()) {
      user.setActive(active);
      users.saveAndFlush(user);
      // Chặn ngay ở API (đọc database); Keycloak được cập nhật qua Kafka.
      identity.changed(user.getId());
      audit.log(tenant, me.id(), active ? "user_unlock" : "user_lock", user.getUsername());
    }
    return view(user);
  }

  private static Account view(User u) {
    return new Account(u.getId(), u.getUsername(), u.getFullName(), u.getRole().name(), u.isActive());
  }
}
