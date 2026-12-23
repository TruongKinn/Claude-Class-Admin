package vn.truongkinn.classadmin.identity;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.common.Outbox;

/**
 * Đồng bộ tài khoản giữa database của app và Keycloak.
 *
 * <p>App là nguồn chính cho vai và trung tâm. Trạng thái khóa và họ tên đi được cả hai chiều. Mật
 * khẩu chỉ gửi thẳng tới Keycloak, không lưu và không đi qua Kafka.
 */
@Service
public class IdentitySync {
  public record UserEvent(UUID userId) {}

  public record InboundEvent(String identityId) {}

  private record Row(UUID id, UUID tenantId, String username, String fullName, String role,
      boolean active, boolean tenantActive, String identityId) {
    boolean enabled() {
      return active && tenantActive;
    }
  }

  private static final String ROWS =
      "select u.id, u.tenant_id, u.username, u.full_name, u.role, u.active, coalesce(t.active, true), u.keycloak_id"
          + " from users u left join tenants t on t.id = u.tenant_id";

  private final JdbcClient jdbc;
  private final IdentityProvider idp;
  private final Outbox outbox;
  private final Audit audit;

  public IdentitySync(JdbcClient jdbc, IdentityProvider idp, Outbox outbox, Audit audit) {
    this.jdbc = jdbc;
    this.idp = idp;
    this.outbox = outbox;
    this.audit = audit;
  }

  /** Tạo bên Keycloak ngay (cần mật khẩu). Giao dịch hỏng thì xóa lại bên Keycloak. */
  @Transactional(propagation = Propagation.MANDATORY)
  public void provision(UUID userId, String password) {
    Row u = row(userId);
    String id = idp.create(u.username(), u.fullName(), password, u.enabled(), u.role());
    TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
      @Override
      public void afterCompletion(int status) {
        if (status != STATUS_COMMITTED) idp.delete(id);
      }
    });
    synced(userId, id);
  }

  /** Dữ liệu mẫu: tài khoản còn sót bên Keycloak thì nhận lại và đặt lại mật khẩu. */
  @Transactional
  public void adopt(UUID userId, String password) {
    Row u = row(userId);
    var existing = idp.findByUsername(u.username());
    String id;
    if (existing.isPresent()) {
      id = existing.get().id();
      idp.update(id, u.fullName(), u.enabled(), u.role());
      idp.resetPassword(id, password);
    } else {
      id = idp.create(u.username(), u.fullName(), password, u.enabled(), u.role());
    }
    synced(userId, id);
  }

  @Transactional
  public void resetPassword(UUID userId, String password) {
    Row u = row(userId);
    if (u.identityId() == null) {
      provision(userId, password);
    } else {
      idp.resetPassword(u.identityId(), password);
      idp.logout(u.identityId());
    }
  }

  /** Ghi sự kiện cùng giao dịch; consumer sẽ đẩy trạng thái mới nhất sang Keycloak. */
  @Transactional(propagation = Propagation.MANDATORY)
  public void changed(UUID userId) {
    jdbc.sql("update users set sync_status = 'PENDING' where id = ?").param(userId).update();
    outbox.publish(Outbox.IDENTITY, userId.toString(), new UserEvent(userId));
  }

  /** Chiều app -> Keycloak. Luôn đọc trạng thái hiện tại nên nhận lặp hay sai thứ tự vẫn đúng. */
  @Transactional
  public void push(UUID userId) {
    Row u = jdbc.sql(ROWS + " where u.id = ?").param(userId).query(IdentitySync::map).optional().orElse(null);
    if (u == null) return;
    String id = u.identityId();
    if (id == null) {
      // Không nhận bừa tài khoản trùng tên bên Keycloak: create sẽ báo lỗi để quản trị xem.
      id = idp.create(u.username(), u.fullName(), null, u.enabled(), u.role());
    } else {
      idp.update(id, u.fullName(), u.enabled(), u.role());
    }
    synced(userId, id);
  }

  public void failed(UUID userId, String error) {
    jdbc.sql("update users set sync_status = 'ERROR', sync_error = left(?, 500) where id = ?")
        .params(String.valueOf(error), userId)
        .update();
  }

  /** Job: gom thay đổi phía Keycloak rồi phát lên Kafka. */
  @Transactional
  public String pull() {
    long since = jdbc.sql("select value from sync_state where name = 'keycloak-events'")
        .query(Long.class).optional().orElse(0L);
    List<IdentityProvider.Change> changes = idp.changesSince(since);
    if (changes.isEmpty()) return "Không có thay đổi từ Keycloak.";
    var ids = new HashSet<String>();
    for (var change : changes) {
      if (ids.add(change.identityId())) {
        outbox.publish(Outbox.IDENTITY_INBOUND, change.identityId(), new InboundEvent(change.identityId()));
      }
    }
    jdbc.sql("insert into sync_state(name, value) values ('keycloak-events', ?)"
            + " on conflict (name) do update set value = excluded.value")
        .param(changes.getLast().time())
        .update();
    return "Nhận " + ids.size() + " tài khoản thay đổi từ Keycloak.";
  }

  /** Chiều Keycloak -> app. */
  @Transactional
  public void apply(String identityId) {
    Row u = jdbc.sql(ROWS + " where u.keycloak_id = ?").param(identityId).query(IdentitySync::map).optional().orElse(null);
    if (u == null) return; // Tài khoản tạo thẳng trên Keycloak: không có vai/trung tâm nên không dùng được app.
    var remote = idp.find(identityId).orElse(null);
    if (remote == null) {
      jdbc.sql("update users set active = false, keycloak_id = null, sync_status = 'SYNCED' where id = ?")
          .param(u.id()).update();
      audit.log(u.tenantId(), null, "keycloak_delete", u.username());
      return;
    }
    // Trung tâm đang khóa thì "disabled" bên Keycloak là do app, không phải ý quản trị.
    boolean active = u.tenantActive() ? remote.enabled() : u.active();
    String name = remote.fullName().isBlank() ? u.fullName() : cut(remote.fullName());
    if (active != u.active() || !name.equals(u.fullName())) {
      jdbc.sql("update users set active = ?, full_name = ?, sync_status = 'SYNCED', synced_at = now() where id = ?")
          .params(active, name, u.id()).update();
      audit.log(u.tenantId(), null, "keycloak_update", u.username() + " active=" + active);
    }
  }

  /** Job đối soát: vá mọi chỗ lệch mà sự kiện bỏ sót. */
  public String reconcile() {
    int created = 0, fixed = 0, removed = 0, errors = 0;
    var known = new HashSet<String>();
    for (Row u : jdbc.sql(ROWS).query(IdentitySync::map).list()) {
      try {
        if (u.identityId() == null) {
          if (u.enabled()) {
            push(u.id());
            known.add(row(u.id()).identityId());
            created++;
          }
          continue;
        }
        known.add(u.identityId());
        var remote = idp.find(u.identityId()).orElse(null);
        if (remote == null) {
          apply(u.identityId());
          removed++;
        } else if (remote.enabled() != u.enabled() || !remote.fullName().equals(u.fullName())) {
          push(u.id());
          fixed++;
        }
      } catch (RuntimeException e) {
        failed(u.id(), e.getMessage());
        errors++;
      }
    }
    int strangers = 0;
    for (int first = 0; ; first += 200) {
      var page = idp.list(first, 200);
      for (var i : page) {
        if (!known.contains(i.id()) && !i.username().startsWith("service-account-")) strangers++;
      }
      if (page.size() < 200) break;
    }
    String summary = "Tạo %d, sửa %d, khóa do đã xóa %d, lạ trên Keycloak %d, lỗi %d."
        .formatted(created, fixed, removed, strangers, errors);
    if (errors > 0) throw new IllegalStateException(summary);
    return summary;
  }

  private static String cut(String name) {
    return name.length() > 120 ? name.substring(0, 120) : name;
  }

  private Row row(UUID id) {
    return jdbc.sql(ROWS + " where u.id = ?").param(id).query(IdentitySync::map).single();
  }

  private void synced(UUID userId, String identityId) {
    jdbc.sql("update users set keycloak_id = ?, sync_status = 'SYNCED', synced_at = now(), sync_error = null where id = ?")
        .params(identityId, userId)
        .update();
  }

  private static Row map(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
    return new Row(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class), rs.getString(3), rs.getString(4),
        rs.getString(5), rs.getBoolean(6), rs.getBoolean(7), rs.getString(8));
  }
}
