package vn.truongkinn.classadmin.platform;

import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.common.Audit;
import vn.truongkinn.classadmin.domain.Tenant;
import vn.truongkinn.classadmin.security.Access;
import vn.truongkinn.classadmin.security.CurrentUser;

/**
 * Thông tin trung tâm. Ghi bằng SQL chỉ đúng cột cần đổi để không đè lên gói Pro vừa được thanh toán
 * cập nhật (Tenant không có cột version).
 */
@Service
public class TenantService {
  public record TenantView(
      UUID id,
      String name,
      String plan,
      boolean pro,
      Instant proUntil,
      boolean trialUsed,
      long pricePerSession,
      Integer classLimit) {}

  private static final Duration TRIAL = Duration.ofDays(14);
  private static final int FREE_CLASSES = 2;

  private final Access access;
  private final CurrentUser me;
  private final JdbcClient jdbc;
  private final Audit audit;

  public TenantService(Access access, CurrentUser me, JdbcClient jdbc, Audit audit) {
    this.access = access;
    this.me = me;
    this.jdbc = jdbc;
    this.audit = audit;
  }

  @Transactional(readOnly = true)
  public TenantView get() {
    Tenant t = access.tenant();
    boolean pro = Access.isPro(t);
    // Dùng thử hết hạn thì trả FREE.
    return new TenantView(
        t.getId(),
        t.getName(),
        pro ? "PRO" : "FREE",
        pro,
        t.getProUntil(),
        t.isTrialUsed(),
        t.getPricePerSession(),
        pro ? null : FREE_CLASSES);
  }

  @Transactional
  public TenantView startTrial() {
    UUID id = me.tenantId();
    int changed =
        jdbc.sql(
                "update tenants set plan = 'PRO', trial_used = true, pro_until = ? where id = ? and trial_used = false"
                    + " and not (plan = 'PRO' and (pro_until is null or pro_until > now()))")
            .params(OffsetDateTime.ofInstant(Instant.now().plus(TRIAL), ZoneOffset.UTC), id)
            .update();
    if (changed == 0) throw ApiException.conflict("Trung tâm đã dùng thử hoặc đang có gói Pro.");
    audit.log(id, me.id(), "trial_start", "PRO");
    return get();
  }

  @Transactional
  public TenantView update(String name, Long pricePerSession) {
    UUID id = me.tenantId();
    if (name != null) {
      jdbc.sql("update tenants set name = ? where id = ?").params(name.trim(), id).update();
      audit.log(id, me.id(), "tenant_rename", name.trim());
    }
    if (pricePerSession != null) {
      jdbc.sql("update tenants set price_per_session = ? where id = ?").params(pricePerSession, id).update();
      audit.log(id, me.id(), "tenant_price", String.valueOf(pricePerSession));
    }
    return get();
  }
}
