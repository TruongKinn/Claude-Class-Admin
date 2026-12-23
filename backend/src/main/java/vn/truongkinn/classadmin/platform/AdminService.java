package vn.truongkinn.classadmin.platform;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.auth.AccountCreator;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Plan;
import vn.truongkinn.classadmin.identity.IdentitySync;
import vn.truongkinn.classadmin.repo.TenantRepository;
import vn.truongkinn.classadmin.repo.UserRepository;
import vn.truongkinn.classadmin.school.Months;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

/** Quản trị nền tảng: xuyên trung tâm, chỉ vai ADMIN được gọi (kiểm ở controller). */
@Service
public class AdminService {
  public record Row(
      UUID id, String name, String plan, boolean pro, boolean active, boolean paid, Instant createdAt) {}

  public record Summary(long tenants, long active, long monthlyRevenue) {}

  private static final String ROWS =
      "select t.id, t.name, t.plan, t.pro_until, t.active, t.created_at, exists(select 1 from payment_orders o"
          + " where o.tenant_id = t.id and o.kind = 'PLAN' and o.status = 'PAID' and o.paid_at >= ?"
          + " and o.paid_at < ?) as paid from tenants t";

  private final TenantRepository tenants;
  private final UserRepository users;
  private final AccountCreator accounts;
  private final IdentitySync identity;
  private final CurrentUser me;
  private final JdbcClient jdbc;
  private final Audit audit;

  public AdminService(
      TenantRepository tenants,
      UserRepository users,
      AccountCreator accounts,
      IdentitySync identity,
      CurrentUser me,
      JdbcClient jdbc,
      Audit audit) {
    this.tenants = tenants;
    this.users = users;
    this.accounts = accounts;
    this.identity = identity;
    this.me = me;
    this.jdbc = jdbc;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public List<Row> list() {
    return rows(ROWS + " order by t.created_at, t.name", monthStart(0), monthStart(1));
  }

  @Transactional
  public Row create(String name, String ownerName, String username, String password) {
    var tenant = accounts.createCenter(name, ownerName, username, password, me.id());
    return row(tenant.getId());
  }

  @Transactional
  public Row update(UUID id, Plan plan, Boolean active) {
    var tenant = tenants.findById(id).orElseThrow(ApiException::notFound);
    boolean pro = Access.isPro(tenant);
    // Cấp Pro tay thì không hạn; đang Pro rồi thì giữ nguyên hạn đã trả tiền.
    if (plan == Plan.PRO && !pro) {
      jdbc.sql("update tenants set plan = 'PRO', pro_until = null where id = ?").param(id).update();
      audit.log(id, me.id(), "admin_plan", "PRO");
    } else if (plan == Plan.FREE) {
      jdbc.sql("update tenants set plan = 'FREE', pro_until = null where id = ?").param(id).update();
      audit.log(id, me.id(), "admin_plan", "FREE");
    }
    if (active != null) {
      jdbc.sql("update tenants set active = ? where id = ?").params(active, id).update();
      audit.log(id, me.id(), active ? "tenant_unlock" : "tenant_lock", tenant.getName());
      users.findByTenantId(id).forEach(u -> identity.changed(u.getId()));
    }
    return row(id);
  }

  @Transactional(readOnly = true)
  public Summary summary() {
    long total = jdbc.sql("select count(*) from tenants").query(Long.class).single();
    long active = jdbc.sql("select count(*) from tenants where active").query(Long.class).single();
    long revenue =
        jdbc.sql(
                "select coalesce(sum(amount), 0) from payment_orders where kind = 'PLAN' and status = 'PAID'"
                    + " and paid_at >= ? and paid_at < ?")
            .params(monthStart(0), monthStart(1))
            .query(Long.class)
            .single();
    return new Summary(total, active, revenue);
  }

  private Row row(UUID id) {
    return rows(ROWS + " where t.id = ?", monthStart(0), monthStart(1), id).getFirst();
  }

  private List<Row> rows(String sql, Object... params) {
    return jdbc.sql(sql)
        .params(params)
        .query((rs, n) -> {
          var until = rs.getObject("pro_until", OffsetDateTime.class);
          boolean pro =
              "PRO".equals(rs.getString("plan")) && (until == null || until.toInstant().isAfter(Instant.now()));
          return new Row(
              rs.getObject("id", UUID.class),
              rs.getString("name"),
              pro ? "PRO" : "FREE",
              pro,
              rs.getBoolean("active"),
              rs.getBoolean("paid"),
              rs.getObject("created_at", OffsetDateTime.class).toInstant());
        })
        .list();
  }

  /** Đầu tháng theo giờ Việt Nam; offset 1 là đầu tháng sau. */
  private static OffsetDateTime monthStart(int offset) {
    return YearMonth.now(Months.ZONE).plusMonths(offset).atDay(1).atStartOfDay(Months.ZONE).toOffsetDateTime();
  }
}
